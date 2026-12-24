#include "options.hpp"

#include <array>
#include <cctype>
#include <istream>
#include <stdexcept>

namespace chess::uci {
namespace {

struct Method {
    SearchMode mode;
    std::string_view name;
};
struct Flag {
    std::string_view name;
    bool Options::*field;
};

constexpr std::string_view methodKey = "SearchMode";
constexpr std::array methods{
    Method{SearchMode::AlphaBeta, "AlphaBeta"},
    Method{SearchMode::PVS, "PVS"},
    Method{SearchMode::Soglia, "Soglia"},
    Method{SearchMode::SogliaU3, "SogliaU3"},
    Method{SearchMode::SogliaConferma, "SogliaConferma"}
};
constexpr std::array flags{
    Flag{"TraceQuestions", &Options::trace},
    Flag{"ReuseDefense", &Options::reuseDefense}
};

bool same(std::string_view left, std::string_view right) {
    if (left.size() != right.size()) return false;
    for (std::size_t i = 0; i < left.size(); ++i)
        if (std::tolower(static_cast<unsigned char>(left[i])) != std::tolower(static_cast<unsigned char>(right[i])))
            return false;
    return true;
}

SearchMode parseMode(std::string_view value) {
    for (const auto& m : methods)
        if (same(m.name, value)) return m.mode;
    std::string message = std::string(methodKey) + " richiede ";
    for (std::size_t i = 0; i < methods.size(); ++i) {
        if (i) message += i + 1 == methods.size() ? " o " : ", ";
        message += methods[i].name;
    }
    throw std::invalid_argument(message);
}

}  // namespace

std::string_view modeName(SearchMode mode) {
    for (const auto& m : methods)
        if (m.mode == mode) return m.name;
    return {};
}

std::vector<std::string> optionLines() {
    constexpr Options defaults{};
    std::vector<std::string> lines;
    auto& combo = lines.emplace_back("option name " + std::string(methodKey) + " type combo default ");
    combo += modeName(defaults.mode);
    for (const auto& m : methods) {
        combo += " var ";
        combo += m.name;
    }
    for (const auto& f : flags)
        lines.push_back("option name " + std::string(f.name) + " type check default " +
                        (defaults.*f.field ? "true" : "false"));
    return lines;
}

void setOption(std::istream& in, Options& options) {
    std::string nameTag, name, valueTag, value, extra;
    if (!(in >> nameTag >> name >> valueTag >> value) || in >> extra)
        throw std::invalid_argument("setoption non valido");
    if (same(nameTag, "name") && same(valueTag, "value")) {
        if (same(name, methodKey)) {
            options.mode = parseMode(value);
            return;
        }
        for (const auto& f : flags) {
            if (!same(name, f.name)) continue;
            if (same(value, "true")) options.*f.field = true;
            else if (same(value, "false")) options.*f.field = false;
            else throw std::invalid_argument(std::string(f.name) + " richiede true o false");
            return;
        }
    }
    throw std::invalid_argument("opzione sconosciuta");
}

}  // namespace chess::uci
