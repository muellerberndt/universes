// Compare exact v4–8 hits on the part of the contact chart in one final book.
#include "reader_common.h"
constexpr int reach=4;
constexpr int opp[12]={3,2,1,0,7,6,5,4,11,10,9,8};
constexpr int near5[12][5]={
    {1,5,7,10,11},{0,5,7,8,9},{3,4,6,10,11},{2,4,6,8,9},
    {2,3,5,9,11},{0,1,4,9,11},{2,3,7,8,10},{0,1,6,8,10},
    {1,3,6,7,9},{1,3,4,5,8},{0,2,6,7,11},{0,2,4,5,10}
};
struct Commands {
    int x[12]{},y[12]{};
    void add(const unsigned char* pages) {
        for(int i=0;i<3;i++){
            int b=pages[i];
            x[b>>3]+=2*(b&1)-1;
            y[b>>3]+=(b&2)-1;
        }
    }
    int detect() const {
        // G=R+B/sqrt(5). Test the rational part first.
        int sx=0,sy=0,xx=0,yy=0,xy=0,rx=0,ry=0,rxy=0;
        for(int i=0;i<12;i++){
            int j=opp[i];
            sx+=x[i]; sy+=y[i];
            xx+=x[i]*x[i]; yy+=y[i]*y[i]; xy+=x[i]*y[i];
            rx+=x[i]*(x[i]-x[j]); ry+=y[i]*(y[i]-y[j]);
            rxy+=x[i]*(y[i]-y[j]);
        }
        bool three=rx==ry && !rxy;
        int px=12*xx-sx*sx-3*rx,py=12*yy-sy*sy-3*ry;
        bool eight=px==py && 12*xy-sx*sy==3*rxy;
        if(!three && !eight) return 0;
        int bx=0,by=0,bxy=0;
        for(int i=0;i<12;i++){
            int ax=0,ay=0;
            for(int j:near5[i]){
                ax+=x[j]-x[opp[j]];
                ay+=y[j]-y[opp[j]];
            }
            bx+=x[i]*ax; by+=y[i]*ay; bxy+=x[i]*ay;
        }
        if(bx!=by || bxy) return 0;
        return int(three && (rx || bx)) + 2*int(eight && (px || bx));
    }
};

int main(int argc,char**argv) try {
    ios::sync_with_stdio(false);
    require(argc==7,"Expected dir depth n home radius held");
    setup();
    string dir=argv[1];
    I depth=stoi(argv[2]),n=stoi(argv[3]),home=stoi(argv[4]),radius=stoi(argv[5]),held=stoi(argv[6]);
    require((!radius && depth>=4 && depth<=9 && 20*(1<<(2*depth))==n && held==n && !home)
      || (depth==13 && radius==3072 && n==(1<<26) && home==n-1 && held>0 && held<=n),"Unknown domain");
    vector<I> index(n,absent);
    I m=0;
    I end=journal(dir,home,n,[&](I id,I d){
        require(index[id]==absent,"Duplicate author");
        index[id]=d;
        ++m;
    });
    require(m==held && (!radius || end==radius),"Wrong book");
    vector<I> ids; ids.reserve(m);
    vector<Node> g(m);
    vector<unsigned char> use(m),seen(m);
    I count=0;
    for(I i=0;i<n;i++) if(index[i]!=absent){
        I p=I(ids.size());
        use[p]=!radius || index[i]<=radius-reach;
        count+=use[p];
        index[i]=p;
        ids.push_back(i);
    }
    for(I p=0;p<m;p++)for(I k=0;k<3;k++){
        I q=across(depth,ids[p],k).first;
        g[p].link[k]=(q<0 || q>=n)?absent:index[q];
    }
    vector<I>().swap(index);
    for(I s=0;s<3;s++){
        auto bytes=read_file<unsigned char>(dir+"/pages-"+to_string(seeds[s])+".bin");
        require(bytes.size()==size_t(n)*3,"Bad page file size");
        for(I p=0;p<m;p++)for(I k=0;k<3;k++){
            unsigned char b=bytes[3*ids[p]+k];
            require(b<96 && bool(b&4)==((b&3)==0 || (b&3)==3),"Bad signs");
            g[p].pages[s][k]=b;
        }
    }
    cout<<"receivers "<<count<<"\n";
    for(I i=0;i<m;i++) if(use[i]){
        I q[64]={i},a=0,b=1;
        seen[i]=1;
        Commands cmd[3]{};
        for(I t=0;t<=reach;t++){
            I stop=b;
            require(stop>a,"No new batch");
            while(a<stop){
                I p=q[a++];
                for(I s=0;s<3;s++) cmd[s].add(g[p].pages[s]);
                if(t==reach) continue;
                for(I k:g[p].link){
                    require(k!=absent,"Incomplete neighbourhood");
                    if(!seen[k]){
                        require(b<64,"Unexpected neighbourhood size");
                        q[b++]=k; seen[k]=1;
                    }
                }
            }
            for(I s=0;s<3;s++){
                int mask=cmd[s].detect();
                if(mask) cout<<seeds[s]<<" "<<ids[i]<<" "<<t+4<<" "<<mask<<"\n";
            }
        }
        for(I j=0;j<b;j++) seen[q[j]]=0;
    }
    cout.flush();
    require(cout.good(),"Write error");
    return 0;
} catch(const exception &e){cerr<<e.what()<<"\n";return 1;}
