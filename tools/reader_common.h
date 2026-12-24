#pragma once
// Contact chart and authenticated journal decoder shared by the two book readers.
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
