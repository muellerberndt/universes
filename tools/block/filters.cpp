// Adapted from ../../grid/early.cpp. The compiler must not reassociate operations.
// Rows in each input array are individual modes in chronological write order.
#include <cmath>
#include <cstdint>

namespace {
using Index = std::int64_t;
constexpr double h = 1./3.;
constexpr double two_pi = 6.283185307179586476925286766559;

struct Filter {
    double x[2];
    double P[2][2];
};
inline Filter initial(double x) {
    return {{x,0.},{{1.,0.},{0.,0.}}};
}

inline void read_p(Filter& a, double y) {
    const double var = a.P[1][1] + 3.;
    const double dx = y-a.x[1];
    const double k[2] = {a.P[0][1]/var, a.P[1][1]/var};
    const double row[2] = {a.P[1][0], a.P[1][1]};
    for (int i=0; i<2; ++i) {
        a.x[i] += k[i]*dx;
        for (int j=0; j<2; ++j) a.P[i][j] -= k[i]*row[j];
    }
}

inline double advance(Filter& a, double k, double alpha, double q, double r,
                      double st, double loop, double transfer) {
    const double g = st*k;
    const double B[3] = {a.P[0][0]*g, a.P[1][0]*g, q};
    const double v = B[0]*g + q + 3.*alpha;
    const double residual = loop - g*a.x[0];
    const double row = -0.5*(std::log(two_pi*v) + residual*residual/v);
    const double e = residual/v;
    const double m[3] = {a.x[0]+B[0]*e, a.x[1]+B[1]*e, B[2]*e};
    double S[3][3] = {{a.P[0][0],a.P[0][1],0.},
                      {a.P[1][0],a.P[1][1],0.},{0.,0.,q}};
    for (int i=0; i<3; ++i)
        for (int j=0; j<3; ++j) S[i][j] -= B[i]*B[j]/v;
    const double F[2][3] = {{r*(1.-h*h*st*k*k), r*h, -h*h*k},
                            {-r*h*st*k*k, r, -h*k}};
    double C[2][3];
    for (int i=0; i<2; ++i) {
        a.x[i] = F[i][0]*m[0]+F[i][1]*m[1]+F[i][2]*m[2];
        for (int j=0; j<3; ++j)
            C[i][j] = F[i][0]*S[0][j]+F[i][1]*S[1][j]+F[i][2]*S[2][j];
    }
    a.x[0] += h*transfer;
    a.x[1] += transfer;
    for (int i=0; i<2; ++i)
        for (int j=0; j<2; ++j)
            a.P[i][j] = C[i][0]*F[j][0]+C[i][1]*F[j][1]+C[i][2]*F[j][2];
    return row;
}

inline double update(Filter& a,double k,double alpha,double q,double r,
                     double st, double o,double g,double c,double j) {
    read_p(a,o);
    double z=advance(a,k,alpha,q,r,st,g,j);
    read_p(a,c);
    return z;
}
}

extern "C" void early(Index first, Index last, Index tmax, Index count,
                      const double* k, const double* alpha, const double* x0,
                      const double* st, const double* o, const double* g, const double* c,
                      const double* j, const double* q, const double* r, double* out) {
    for (Index i=first; i<last; ++i) {
        for (Index u=0; u<count; ++u) {
            Filter a=initial(x0[i]);
            double score=0.;
            for (Index t=0; t<tmax/2; ++t) {
                const Index z=i*tmax+t;
                score+=update(a,k[i],alpha[i],q[u],r[u],st[t],o[z],g[z],c[z],j[z]);
            }
            out[i*count+u]=score;
        }
    }
}

extern "C" void spread(Index first, Index last, Index tmax,
                       const double* k, const double* alpha, const double* x0,
                       const double* st, const double* o, const double* g, const double* c,
                       const double* j, const double* q, const double* r,
                       double* state, double* dispersions) {
    const Index half=tmax/2;
    for (Index i=first; i<last; ++i) {
        Filter a=initial(x0[i]);
        double mean[2]={},second[2][2]={},noise[2][2]={};
        for (Index t=0; t<half; ++t) {
            const Index z=i*tmax+t;
            for (int r0=0;r0<2;++r0) {
                mean[r0]+=a.x[r0];
                for (int s=0;s<2;++s) {
                    second[r0][s]+=a.x[r0]*a.x[s];
                    noise[r0][s]+=a.P[r0][s];
                }
            }
            update(a,k[i],alpha[i],q[i],r[i],st[t],o[z],g[z],c[z],j[z]);
        }
        for (int r0=0;r0<2;++r0) {
            state[6*i+r0]=a.x[r0];
            for (int s=0;s<2;++s) {
                state[6*i+2+r0*2+s]=a.P[r0][s];
                dispersions[4*i+r0*2+s]=second[r0][s]/half
                    -(mean[r0]/half)*(mean[s]/half)+noise[r0][s]/half;
            }
        }
    }
}

extern "C" void held(Index first, Index last, Index tmax,
                     const double* k, const double* alpha,
                     const double* st, const double* o, const double* g, const double* c,
                     const double* j, const double* q, const double* r,
                     const double* state, const double* dispersions,
                     const double* lengths, const double* causal,
                     double* scores,double* carry,double* reset) {
    const Index half=tmax/2;
    for (Index i=first; i<last; ++i) {
        const double *m=state+6*i,*s=dispersions+4*i;
        Filter a={{m[0],m[1]},{{m[2],m[3]},{m[4],m[5]}}};
        Filter b{},d{};
        Index next=half;
        double frozen=0.,left=0.,right=0.;
        for (Index t=half;t<tmax;++t) {
            if (t==next) {
                b=a;
                d={{0.,0.},{{s[0],s[1]},{s[2],s[3]}}};
                frozen=causal[t];
                next+=static_cast<Index>(lengths[i]);
            }
            const Index z=i*tmax+t;
            left+=advance(b,k[i],alpha[i],q[i],r[i],frozen,g[z],j[z]);
            right+=advance(d,k[i],alpha[i],q[i],r[i],frozen,g[z],j[z]);
            scores[i*(tmax-half)+t-half]=update(a,k[i],alpha[i],q[i],r[i],st[t],o[z],g[z],c[z],j[z]);
        }
        carry[i]=left;
        reset[i]=right;
    }
}

// The process and detector normal draws are already projected. Noise buffers
// for the three measured channels are private writable copies of the spool.
extern "C" void synth(Index first, Index last, Index tmax,
                       const double* k, const double* alpha, const double* x0,
                       const double* st, const double* j, const double* q, const double* r,
                       const double* process, double* o, double* g, double* c) {
    for (Index i=first; i<last; ++i) {
        double x=x0[i],p=0.;
        for (Index t=0;t<tmax;++t) {
            const Index z=i*tmax+t;
            const double et=process[z]*std::sqrt(q[i]);
            o[z]=p+o[z]*std::sqrt(3.);
            g[z]=st[t]*k[i]*x+et+g[z]*std::sqrt(3.*alpha[i]);
            const double newp=r[i]*(p-h*st[t]*k[i]*k[i]*x)+j[z]-h*k[i]*et;
            x=r[i]*((1.-h*h*st[t]*k[i]*k[i])*x+h*p)+h*j[z]-h*h*k[i]*et;
            p=newp;
            c[z]=p+c[z]*std::sqrt(3.);
        }
    }
}
