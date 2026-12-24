// Janus v1 from released author pages and receiver journals only.
// c++ -std=c++17 -O3 -Wall -Wextra reader.cpp -o reader
// ./reader RELEASE_DIR RUN HOMES SEED HOME [HOME ...]
// stdout: home version cumulative_seals U X0 ... X11 Y0 ... Y11
// Check the return code before using stdout. Verify the manifest hashes or
// sparse byte coverage and last versions separately against the release.

#include <array>
#include <charconv>
#include <cstdint>
#include <iostream>
#include <limits>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>
#ifdef _WIN32
#define NOMINMAX
#include <windows.h>
#else
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#endif

using std::uint32_t;
using std::uint64_t;
using std::int64_t;
using std::string;
using std::to_string;

[[noreturn]] static void fail(const string &reason) {
    throw std::runtime_error(reason);
}

// A full-length sparse pages file is fine. Only touch bytes named in a journal.
// An unpopulated sparse block reads as zero, an invalid Janus page.
class File {
public:
    const unsigned char *data = nullptr;
    std::size_t size = 0;
    File(const File &) = delete;
    File &operator=(const File &) = delete;
    explicit File(const string &path) {
#ifdef _WIN32
        HANDLE fd = CreateFileA(path.c_str(), GENERIC_READ, FILE_SHARE_READ,
                                nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);
        if (fd == INVALID_HANDLE_VALUE) fail("cannot open " + path);
        LARGE_INTEGER length{};
        HANDLE map = nullptr;
        if (GetFileSizeEx(fd, &length) && length.QuadPart > 0 &&
            uint64_t(length.QuadPart) <= SIZE_MAX) {
            size = std::size_t(length.QuadPart);
            map = CreateFileMappingA(fd, nullptr, PAGE_READONLY, 0, 0, nullptr);
        }
        CloseHandle(fd);
        if (map) {
            data = static_cast<const unsigned char *>(MapViewOfFile(map, FILE_MAP_READ, 0, 0, 0));
            CloseHandle(map);
        }
#else
        int fd = open(path.c_str(), O_RDONLY);
        if (fd < 0) fail("cannot open " + path);
        struct stat st{};
        if (fstat(fd, &st) == 0 && st.st_size > 0 && uint64_t(st.st_size) <= SIZE_MAX) {
            size = std::size_t(st.st_size);
            void *map = mmap(nullptr, size, PROT_READ, MAP_PRIVATE, fd, 0);
            if (map != MAP_FAILED) data = static_cast<const unsigned char *>(map);
        }
        close(fd);
#endif
        if (!data) fail("empty file or mapping failed: " + path);
    }
    ~File() {
#ifdef _WIN32
        UnmapViewOfFile(data);
#else
        munmap(const_cast<unsigned char *>(data), size);
#endif
    }
};

static uint32_t number(const string &s) {
    uint32_t n = 0;
    auto result = std::from_chars(s.data(), s.data() + s.size(), n);
    if (result.ec != std::errc{} || result.ptr != s.data() + s.size())
        fail("expected a nonnegative 32-bit integer, got " + s);
    return n;
}

static uint32_t word(const unsigned char *p) {
    return uint32_t(p[0]) | (uint32_t(p[1]) << 8) |
           (uint32_t(p[2]) << 16) | (uint32_t(p[3]) << 24);
}

static void read_home(const string &dir, const File &pages, uint32_t homes,
                      uint32_t home, bool settled) {
    File journal(dir + "journal-" + to_string(home) + ".u32");
    std::vector<uint64_t> seen((uint64_t(homes) + 63) / 64);
    std::array<int64_t,12> x{}, y{};
    int64_t n = 0, u = 0;
    uint64_t v = 4;
    const auto *p = journal.data, *end = p + journal.size;
    auto error = [&](const string &s) {
        fail("home " + to_string(home) + " v" + to_string(v) + ": " + s);
    };
    while (p < end) {
        if (end - p < 8 || word(p) != v) error("missing or nonconsecutive version");
        uint32_t runs = word(p + 4);
        p += 8;
        if (!runs || uint64_t(end - p) < 8ULL * runs) error("empty or truncated event");
        if (v == 4 && (runs != 1 || word(p) != home || word(p + 4) != home + 1))
            error("first seal must be the receiver alone");
        for (uint32_t k = 0; k < runs; ++k, p += 8) {
            uint32_t first = word(p), stop = word(p + 4);
            if (first >= stop || stop > homes) error("source interval out of bounds");
            n += stop - first;
            for (uint32_t id = first; id < stop; ++id) {
                auto &block = seen[id >> 6];
                uint64_t bit = uint64_t(1) << (id & 63);
                if (block & bit) error("duplicate source " + to_string(id));
                block |= bit;
                const auto *source = pages.data + 3ULL * id;
                for (int slot = 0; slot < 3; ++slot) {
                    unsigned page = source[slot], port = page >> 3;
                    int a = 2 * int(page & 1) - 1;
                    int b = int(page & 2) - 1;
                    int decision = int((page >> 1) & 2) - 1;
                    if (port >= 12 || decision != a * b)
                        error("missing or invalid page at source " + to_string(id)
                              + " slot " + to_string(slot));
                    x[port] += a;
                    y[port] += b;
                    u += decision;
                }
            }
        }
        if (v == 5 && n != 4) error("expected three contacts");
        std::cout << home << ' ' << v << ' ' << n << ' ' << u;
        for (auto value : x) std::cout << ' ' << value;
        for (auto value : y) std::cout << ' ' << value;
        std::cout << '\n';
        ++v;
    }
    if (v < 6) error("missing contact event");
    if (settled && n != homes) error("missing sources in settled journal");
}

int main(int argc, char **argv) try {
    std::ios::sync_with_stdio(false);
    if (argc < 6) fail("usage: reader RELEASE_DIR RUN HOMES SEED HOME [HOME ...]");
    const string run = argv[2], dir = string(argv[1]) + "/" + run + "/";
    uint32_t homes = number(argv[3]), seed = number(argv[4]);
    File pages(dir + "pages-" + to_string(seed) + ".bin");
    if (pages.size != 3ULL * homes) fail("page file must span three bytes per home");
    std::set<uint32_t> requested;
    for (int i = 5; i < argc; ++i) {
        uint32_t home = number(argv[i]);
        if (home >= homes || !requested.insert(home).second)
            fail("invalid or duplicate receiver " + to_string(home));
        read_home(dir, pages, homes, home, run.rfind("sphere-L", 0) == 0);
    }
    std::cout.flush();
    if (!std::cout) fail("writing rows failed");
    return 0;
} catch (const std::exception &e) {
    std::cerr << "reader: " << e.what() << '\n';
    return 1;
}
