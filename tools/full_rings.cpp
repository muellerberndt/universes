// Retrospective detector inputs from one published primary journal.
// c++ -std=c++17 -O3 -Wall -Wextra full_rings.cpp -o full_rings
// ./full_rings RUN_DIRECTORY CHART_DEPTH HOME_COUNT PRIMARY RADIUS HELD > book.bin
// Set RADIUS to zero on settled spheres. Use full_rings.py for validation.
// No simulation and no imputed page contents. Only delivered IDs enter the graph.
#include "reader_common.h"

using Row=array<I,26>;  // count, U, X0..11, Y0..11
using Tick=array<Row,3>;

void emit(I value) {
    cout.write(reinterpret_cast<const char*>(&value),sizeof(value));
}

int main(int argc,char **argv) try {
    ios::sync_with_stdio(false);
    const auto start=chrono::steady_clock::now();
    require(argc==7,"Expected directory, depth, homes, primary, radius, seal count");
    setup();
    const string dir=argv[1];
    I level=stoi(argv[2]),n=stoi(argv[3]),home=stoi(argv[4]);
    I radius=stoi(argv[5]),m=stoi(argv[6]);
    require(level>=4 && level<=13 && 0<=home && home<n && 0<m && m<=n, "Invalid dimensions");
    require((!radius && n==m && level<=9 && n==20*(1<<(2*level))) ||
            (radius>=6 && radius<=3072 && n==(1<<(2*level))),"Unexpected chart");
    set<I> targets, named={home};
    for (I k=0;k<3;k++) {
        named.insert(across(level,home,k).first);
        I p=home,slot=k,len=0;
        do {
            require(0<=p && p<n && len<6,"Ring leaves chart");
            targets.insert(p);
            auto [q,back]=across(level,p,slot);
            p=q;
            slot=(back+1)%3;
            len++;
        } while (p!=home);
        require(len==5 || len==6,"Ring size");
    }
    require(includes(targets.begin(),targets.end(),named.begin(),named.end()),"Missing neighbours");
    // Compact adjacency in the primary's actual order of receipt.
    vector<I> rank(n,absent),ids;
    ids.reserve(m);
    I end=journal(dir,home,n,[&](I id,I) {
        require(rank[id]==absent && I(ids.size())<m,"Duplicate or unexpected seal");
        rank[id]=I(ids.size());
        ids.push_back(id);
    });
    require(I(ids.size())==m && (!radius || end==radius),"Primary journal extent");
    vector<Node> graph(m);
    for (I p=0;p<m;p++) for (I k=0;k<3;k++) {
        I j=across(level,ids[p],k).first;
        graph[p].link[k]=(j>=0 && j<n)?rank[j]:absent;
    }
    for (I s=0;s<3;s++) {
        auto pages=read_file<unsigned char>(dir+"/pages-"+to_string(seeds[s])+".bin");
        require(pages.size()==size_t(n)*3,"Missing bytes in pages file");
        for (I p=0;p<m;p++) for (I k=0;k<3;k++) {
            unsigned char b=pages[3*ids[p]+k];
            require(b<96 && bool(b&4)==((b&3)==0 || (b&3)==3),"Invalid delivered page");
            graph[p].pages[s][k]=b;
        }
    }
    vector<I>().swap(ids);
    vector<int16_t> dist(m);
    vector<I> queue(m);
    emit(home); emit(m); emit(I(targets.size()));
    for (I h:targets) {
        bool measured=named.count(h)!=0;
        I depth=radius ? radius-(h==home?0:measured?1:3) : 32000;
        fill(dist.begin(),dist.end(),-1);
        require(rank[h]!=absent,"Missing target");
        I size=1,far=0;
        queue[0]=rank[h];
        dist[rank[h]]=0;
        for (I i=0;i<size;i++) {
            I p=queue[i],t=dist[p];
            far=t;
            if (t==depth) continue;
            for (I q:graph[p].link) {
                require(q!=absent,"Required seal absent from primary book");
                if (dist[q]<0) {
                    dist[q]=int16_t(t+1);
                    queue[size++]=q;
                }
            }
        }
        require(radius ? far==depth : size==m,"Insufficient coverage");
        // Compare every ID and its arrival version on each named journal.
        if (measured) {
            vector<unsigned char> seen(m);
            I verified=0;
            I last=journal(dir,h,n,[&](I id,I t){
                I j=rank[id];
                require(j>=0 && dist[j]==t && !seen[j],"Delivery mismatch");
                seen[j]=1;
                verified++;
            });
            require(last==far && verified==size,"Journal endpoint mismatch");
        }
        vector<Tick> data(far+1,Tick{});
        for (I p=0;p<m;p++) {
            I t=dist[p];
            if (t<0) continue;
            Tick &tick=data[t];
            for (I s=0;s<3;s++) {
                Row &row=tick[s];
                row[0]++;
                for (I b:graph[p].pages[s]) {
                    I port=b>>3;
                    row[1]+=((b>>1)&2)-1;
                    row[2+port]+=2*(b&1)-1;
                    row[14+port]+=(b&2)-1;
                }
            }
        }
        for (I t=1;t<=far;t++) for (I s=0;s<3;s++) for (I k=0;k<26;k++)
            data[t][s][k]+=data[t-1][s][k];
        require(data.back()[0][0]==size,"Seal total");
        emit(h); emit(far+1);
        cout.write(reinterpret_cast<const char*>(data.data()),data.size()*sizeof(Tick));
    }
    cout.flush();
    require(cout.good(),"Writing output failed");
    cerr<<dir<<" home "<<home<<" seals "<<m<<" visits "<<targets.size()<<" seconds "
        <<chrono::duration<double>(chrono::steady_clock::now()-start).count()<<"\n";
    return 0;
} catch (const exception &e) {
    cerr<<"full_rings: "<<e.what()<<"\n";
    return 1;
}
