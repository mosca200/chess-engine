#include "options.hpp"

#include <array>
#include <cctype>
#include <istream>
#include <stdexcept>

namespace chess::uci {
namespace {

template<class T>
struct Choice {
    T mode;
    std::string_view name;
};
struct Flag {
    std::string_view name;
    bool Options::*field;
};

constexpr std::string_view methodKey = "SearchMode";
constexpr std::array methods{
    Choice{SearchMode::AlphaBeta, "AlphaBeta"},
    Choice{SearchMode::PVS, "PVS"},
    Choice{SearchMode::Soglia, "Soglia"},
    Choice{SearchMode::SogliaU3, "SogliaU3"},
    Choice{SearchMode::SogliaConferma, "SogliaConferma"}
};
constexpr std::string_view profileKey = "ProfileSearch";
constexpr std::array profiles{
    Choice{ProfileMode::Off, "Off"},
    Choice{ProfileMode::Summary, "Summary"},
    Choice{ProfileMode::Detail, "Detail"}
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

auto parseChoice(std::string_view key, const auto& choices, std::string_view value) {
    for (const auto& m : choices)
        if (same(m.name, value)) return m.mode;
    std::string message = std::string(key) + " richiede ";
    for (std::size_t i = 0; i < choices.size(); ++i) {
        if (i) message += i + 1 == choices.size() ? " o " : ", ";
        message += choices[i].name;
    }
    throw std::invalid_argument(message);
}

std::string_view choiceName(const auto& choices, auto mode) {
    for (const auto& m : choices)
        if (m.mode == mode) return m.name;
    return {};
}

std::string comboLine(std::string_view key, const auto& choices, auto initial) {
    auto combo = "option name " + std::string(key) + " type combo default ";
    combo += choiceName(choices, initial);
    for (const auto& m : choices) {
        combo += " var ";
        combo += m.name;
    }
    return combo;
}

}  // namespace

std::string_view modeName(SearchMode mode) {
    return choiceName(methods, mode);
}

std::vector<std::string> optionLines() {
    constexpr Options defaults{};
    std::vector<std::string> lines;
    lines.push_back(comboLine(methodKey, methods, defaults.mode));
    for (const auto& f : flags)
        lines.push_back("option name " + std::string(f.name) + " type check default " +
                        (defaults.*f.field ? "true" : "false"));
    lines.push_back(comboLine(profileKey, profiles, defaults.profile));
    return lines;
}

void setOption(std::istream& in, Options& options) {
    std::string nameTag, name, valueTag, value, extra;
    if (!(in >> nameTag >> name >> valueTag >> value) || in >> extra)
        throw std::invalid_argument("setoption non valido");
    if (same(nameTag, "name") && same(valueTag, "value")) {
        if (same(name, methodKey)) {
            options.mode = parseChoice(methodKey, methods, value);
            return;
        }
        if (same(name, profileKey)) {
            options.profile = parseChoice(profileKey, profiles, value);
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
