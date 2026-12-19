// Quadratic likelihood in the input direction, for one target (k, alpha).
// The state mean has N responses. Its 2x2 covariance is outcome independent.
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace {
using I = std::int64_t;
constexpr double H = 1./3.;
constexpr double Tau = 6.283185307179586476925286766559;
constexpr int MAX_N = 24;

struct State {
    double x[2][MAX_N]{};
    double p[2][2]{};
    void open(int n, const double* x0) {
        p[0][0]=1.;
        std::copy_n(x0,n,x[0]);
    }
    void read(int n,const double* y) {
        double a=p[1][0], b=p[1][1], den=b+3.;
        for (int i=0; i<2; ++i) {
            double w=p[i][1]/den;
            for (int j=0;j<n;++j) x[i][j]+=w*(y[j]-x[1][j]);
            p[i][0]-=w*a;
            p[i][1]-=w*b;
        }
    }
};

// Output stores one constant and an n-by-n matrix. Terms are accumulated
// into its upper triangle, reflected on return.
inline void sym_add(int n,double* M,double w,const double* v) {
    for (int j=0;j<n;++j) {
        double factor=w*v[j];
        for (int k=j;k<n;++k) M[j*n+k]+=factor*v[k];
    }
}
inline void reflect(int n,double* M) {
    for (int j=0;j<n;++j) for (int k=j+1;k<n;++k) M[k*n+j]=M[j*n+k];
}

struct Record {
    int n;
    I T;
    double k,a;
    const double *s,*x0,*y;
    const double* at(I t,int ch) const { return y+(ch*T+t)*n; }

    void step(State& f,I t,double stiffness,double q,double r,
              bool meters,double* form) const {
        if (meters) f.read(n,at(t,0));
        const auto loop = at(t,1);
        const auto j = at(t,3);
        const double h=stiffness*k;
        const double b[3]={f.p[0][0]*h,f.p[1][0]*h,q};
        const double v=b[0]*h+q+3.*a;
        double covariance[3][3]={{f.p[0][0],f.p[0][1],0},
                                 {f.p[1][0],f.p[1][1],0},{0,0,q}};
        for (int l=0;l<3;++l)
            for (int m=0;m<3;++m)
                covariance[l][m]-=b[l]*b[m]/v;

        const double A[2][3]={{r*(1.-H*H*stiffness*k*k),r*H,-H*H*k},
                              {-r*H*stiffness*k*k,r,-H*k}};
        double residual[MAX_N];
        for (int l=0;l<n;++l) {
            residual[l]=loop[l]-h*f.x[0][l];
            const double e=residual[l]/v;
            const double z[3]={f.x[0][l]+b[0]*e,f.x[1][l]+b[1]*e,b[2]*e};
            f.x[0][l]=A[0][0]*z[0]+A[0][1]*z[1]+A[0][2]*z[2]+H*j[l];
            f.x[1][l]=A[1][0]*z[0]+A[1][1]*z[1]+A[1][2]*z[2]+j[l];
        }
        if (form) {
            *form-=.5*std::log(Tau*v);
            sym_add(n,form+1,-.5/v,residual);
        }
        for (int l=0;l<2;++l) {
            double c[3];
            for (int m=0;m<3;++m)
                c[m]=A[l][0]*covariance[0][m]+A[l][1]*covariance[1][m]
                    +A[l][2]*covariance[2][m];
            for (int m=0;m<2;++m)
                f.p[l][m]=c[0]*A[m][0]+c[1]*A[m][1]+c[2]*A[m][2];
        }
        if (meters) f.read(n,at(t,2));
    }
};
}

// Constant and quadratic part for every early grid setting.
extern "C" void search(int n,I T,double k,double alpha,const double* s,
            const double* x0,const double* y,const double* q,const double* r,
            double* out) {
    Record d{n,T,k,alpha,s,x0,y};
    for (int a=0;a<108;++a) {
        State f;
        f.open(n,x0);
        for (I t=0;t<T/2;++t) d.step(f,t,s[t],q[a],r[a],true,out);
        reflect(n,out+1);
        out+=n*n+1;
    }
}

// Three unique reset covariance entries from early pre-write means and
// covariances, each as a constant and a quadratic form in the rotation.
extern "C" void spread_forms(int n,I T,double k,double alpha,const double* s,
            const double* x0,const double* y,double q,double r,double* out) {
    Record d{n,T,k,alpha,s,x0,y};
    State f;
    f.open(n,x0);
    double sum[2][MAX_N]{};
    const I half=T/2;
    for (I t=0;t<half;++t) {
        for (int i=0;i<2;++i)
            for (int j=0;j<n;++j) sum[i][j]+=f.x[i][j];
        for (int a=0;a<3;++a) {
            const int i=a/2,j=(a+1)/2;
            double* block=out+a*(1+n*n);
            block[0]+=f.p[i][j];
            for (int l=0;l<n;++l) for (int m=0;m<n;++m)
                block[1+l*n+m]+=f.x[i][l]*f.x[j][m];
        }
        d.step(f,t,s[t],q,r,true,nullptr);
    }
    for (int a=0;a<3;++a) {
        const int i=a/2,j=(a+1)/2;
        out[0]/=half;
        for (int l=0;l<n;++l) for (int m=0;m<n;++m)
            out[1+l*n+m]=out[1+l*n+m]/half-(sum[i][l]/half)*(sum[j][m]/half);
        out+=1+n*n;
    }
}

// Full held score, carried, then three reset scores at P_identity, P_lo, P_hi.
extern "C" void held_forms(int n,I T,double k,double alpha,const double* s,
            const double* x0,const double* y,double q,double r,
            I seg,const double* causal,const double* P,double* out) {
    Record d{n,T,k,alpha,s,x0,y};
    State f[5];
    f[0].open(n,x0);
    for (I t=0;t<T/2;++t) d.step(f[0],t,s[t],q,r,true,nullptr);
    I next=T/2;
    double frozen=0;
    for (I t=T/2;t<T;++t) {
        if (t==next) {
            f[1]=f[0];
            for (int b=0;b<3;++b) {
                f[2+b]=State{};
                for (int i=0;i<2;++i) for (int j=0;j<2;++j)
                    f[2+b].p[i][j]=P[4*b+2*i+j];
            }
            frozen=causal[t];
            next+=seg;
        }
        for (int b=0;b<5;++b)
            d.step(f[b],t,b==0?s[t]:frozen,q,r,b==0,out+b*(1+n*n));
    }
    for (int b=0;b<5;++b) reflect(n,out+1+b*(1+n*n));
}

// Generate synthetic vector responses with the same corner-normal projections,
// initial opening difference, observed transfer series, gain and fitted q.
extern "C" void synth_forms(int n,I T,double k,double alpha,const double* s,
            const double* x0,double* y,double q,double r,const double* process) {
    double x[MAX_N],p[MAX_N]{};
    std::copy_n(x0,n,x);
    for (I t=0;t<T;++t) {
        const double st=s[t];
        for (int i=0;i<n;++i) {
            double* u=y+n*t+i;
            const double j=u[3*T*n],eta=process[n*t+i]*std::sqrt(q);
            u[0]=p[i]+u[0]*std::sqrt(3.);
            u[T*n]=st*k*x[i]+eta+u[T*n]*std::sqrt(3.*alpha);
            const double pp=r*(p[i]-H*st*k*k*x[i])+j-H*k*eta;
            x[i]=r*((1.-H*H*st*k*k)*x[i]+H*p[i])+H*j-H*H*k*eta;
            p[i]=pp;
            u[2*T*n]=pp+u[2*T*n]*std::sqrt(3.);
        }
    }
}
