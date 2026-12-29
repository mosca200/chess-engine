#pragma once

#include "search.hpp"

#include <mutex>
#include <ostream>
#include <sstream>

namespace chess::uci {

struct Observers {
    Search::Listener level;
    Search::Observer question;
    Search::RootObserver initial;
    Search::DefenseObserver defense;
    Search::ProfileObserver profile;
};

// Il comando isready puo' scrivere mentre il worker pubblica un livello.
// Il lock copre una sola riga, inclusa la consegna al lettore della pipe.
class Output {
public:
    explicit Output(std::ostream& sink) : sink_(sink) {}

    template<class... Args>
    void send(const Args&... args) {
        std::ostringstream line;
        (line << ... << args);
        std::lock_guard lock(mutex_);
        sink_ << line.str() << std::endl;
    }

    void hello();
    void evidence(const RootEvidence& trace, const Report& report);
    void iteration(const Report& report, SearchMode mode);
    void result(const Report& report, const Board& board, SearchMode mode, std::size_t ttBytes);
    Observers observers(SearchMode mode, bool trace, ProfileMode profile = ProfileMode::Off);

private:
    std::ostream& sink_;
    std::mutex mutex_;
};

}  // namespace chess::uci
