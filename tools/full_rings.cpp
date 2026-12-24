// Retrospective detector inputs from one published primary journal.
// c++ -std=c++17 -O3 -Wall -Wextra full_rings.cpp -o full_rings
// ./full_rings RUN_DIRECTORY CHART_DEPTH HOME_COUNT PRIMARY RADIUS HELD > book.bin
// Set RADIUS to zero on settled spheres. Use full_rings.py for validation.
// No simulation and no imputed page contents. Only delivered IDs enter the graph.
#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

using namespace std;
using I = int32_t;
using U = uint32_t;
constexpr I absent = -1;
constexpr I seeds[] = {321, 881, 20261224};
constexpr I faces[20][3] = {
    {0,1,2},{0,3,1},{0,2,4},{0,6,3},{0,4,6},{1,5,2},{1,3,7},
    {1,7,5},{2,8,4},{2,5,8},{3,6,9},{3,9,7},{4,10,6},{4,8,10},
    {5,7,11},{5,11,8},{6,10,9},{7,9,11},{8,11,10},{9,10,11}
};
pair<I,I> base[20][3];

void require(bool flag, const char *reason) {
    if (!flag) throw runtime_error(reason);
}

void setup() {
    const uint16_t check = 1;
    require(*reinterpret_cast<const unsigned char*>(&check)==1, "Requires little endian");
    for (I i=0;i<20;i++) for (I k=0;k<3;k++) {
        I matches=0;
        for (I j=0;j<20;j++) for (I s=0;s<3;s++) {
            if (faces[i][k]==faces[j][(s+1)%3] && faces[i][(k+1)%3]==faces[j][s]) {
                base[i][k]={j,s};
                matches++;
            }
        }
        require(matches==1, "Base chart");
    }
}

// Directed contacts of Screen, computed recursively from parent slots.
pair<I,I> across(I depth,I i,I k) {
    if (!depth) return base[i][k];
    I parent=i/4, t=i%4;
    if (t==3) return {4*parent+(k+1)%3,1};
    if (k==1) return {4*parent+3,(t+2)%3};
    auto [j,s]=across(depth-1,parent,k==0?t:(t+2)%3);
    return {4*j+(s+(k==0))%3,2-k};
}

template <class T> vector<T> read_file(const string &path) {
    ifstream f(path,ios::binary|ios::ate);
    require(f.good(), "Missing input file");
    auto n=f.tellg();
    require(n>0 && size_t(n)%sizeof(T)==0, "Invalid file length");
    vector<T> data(size_t(n)/sizeof(T));
    f.seekg(0);
    f.read(reinterpret_cast<char*>(data.data()),n);
    require(f.good(),"Short read");
    return data;
}

template <class F>
I journal(const string &dir,I home,I n,F accept) {
    const auto a=read_file<U>(dir+"/journal-"+to_string(home)+".u32");
    size_t p=0;
    U v=4;
    while (p<a.size()) {
        require(p+2<=a.size() && a[p]==v, "Journal version");
        U count=a[p+1];
        p+=2;
        require(count && count<=(a.size()-p)/2, "Journal length");
        if (v==4) require(count==1 && a[p]==U(home) && a[p+1]==U(home+1), "First seal");
        for (U k=0;k<count;k++) {
            U begin=a[p],end=a[p+1];
            p+=2;
            require(begin<end && end<=U(n),"Seal bounds");
            for (U id=begin;id<end;id++) accept(I(id),I(v)-4);
        }
        v++;
    }
    return I(v)-5;
}

struct Node {
    I link[3];
    unsigned char pages[3][3];
};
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
