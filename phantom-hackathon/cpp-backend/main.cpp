#include "crow_all.h"
#include "json.hpp"
#include <fstream>
#include <iostream>
#include <string>
#include <unordered_map>
#include <filesystem>
#include <chrono>

using json = nlohmann::json;
using namespace std::chrono;

std::string currentSession;
std::filesystem::path DATA_FILE = "../data/users.json";

json loadUsers() {
    if (!std::filesystem::exists(DATA_FILE.parent_path())) {
        std::filesystem::create_directories(DATA_FILE.parent_path());
    }
    try {
        std::ifstream f(DATA_FILE);
        return json::parse(f);
    } catch (...) {
        // Create sample
        json sample = {
            {"users", {
                {"demo@uni", {
                    {"academic", json::array({
                        {{"id", "1"}, {"name", "Math 101"}, {"credits", 3}, {"grade", 3.7}},
                        {{"id", "2"}, {"name", "Physics"}, {"credits", 4}, {"grade", 3.2}}
                    })},
                    {"cocurricular", json::array({
                        {{"id", "1"}, {"name", "Debate Club"}, {"hours", 25}, {"achievement", "Best Speaker"}},
                        {{"id", "2"}, {"name", "Sports"}, {"hours", 40}, {"achievement", ""}}
                    })}
                }}
            }}
        };
        std::ofstream o(DATA_FILE);
        o << sample.dump(2);
        return sample;
    }
}

void saveUsers(const json&amp; users) {
    std::ofstream o(DATA_FILE);
    o << users.dump(2);
}

std::string generateId() {
    return std::to_string(duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count());
}

int main() {
    crow::SimpleApp app;
    CROW_ROUTE(app, "/api/register").methods("POST")([](const crow::request&amp; req) {
        auto body = json::parse(req.body);
        std::string email = body.value("email", "");
        if (email.empty()) return crow::response(400, "{\"error\":\"Email required\"}");

        json users = loadUsers();
        if (users["users"].contains(email)) {
            return crow::response(409, "{\"error\":\"User exists. Login instead.\"}");
        }

        users["users"][email] = {{"academic", json::array()}, {"cocurricular", json::array()}};
        saveUsers(users);
        currentSession = email;
        return crow::response(200, users["users"][email].dump());
    });

    CROW_ROUTE(app, "/api/login").methods("POST")([](const crow::request&amp; req) {
        auto body = json::parse(req.body);
        std::string email = body.value("email", "");
        if (email.empty()) return crow::response(400, "{\"error\":\"Email required\"}");

        json users = loadUsers();
        if (!users["users"].contains(email)) {
            return crow::response(404, "{\"error\":\"User not found. Register first.\"}");
        }

        currentSession = email;
        json resp = {{"success", true}, {"user", email}};
        return crow::response(200, resp.dump());
    });

    CROW_ROUTE(app, "/api/logout").methods("POST")([]() {
        currentSession = "";  
        json resp = {{"success", true}};
        return crow::response(200, resp.dump());
    });

    CROW_ROUTE(app, "/api/records").methods("GET")([]() {
        if (currentSession.empty()) return crow::response(401, "{\"error\":\"Not logged in\"}");

        json users = loadUsers();
        json userData = users["users"].value(currentSession, {{"academic", json::array()}, {"cocurricular", json::array()}});
        return crow::response(200, userData.dump());
    });

    CROW_ROUTE(app, "/api/academic").methods("POST")([](const crow::request&amp; req) {
        if (currentSession.empty()) return crow::response(401, "{\"error\":\"Not logged in\"}");

        auto body = json::parse(req.body);
        std::string name = body.value("name", "");
        if (name.empty() || !body.contains("credits") || !body.contains("grade")) {
            return crow::response(400, "{\"error\":\"Missing fields\"}");
        }

        json users = loadUsers();
        json&amp; userData = users["users"][currentSession];
        json newRecord = {{"id", generateId()}, {"name", name}, {"credits", body["credits"]}, {"grade", body["grade"]}};
        userData["academic"].push_back(newRecord);
        saveUsers(users);
        return crow::response(200, newRecord.dump());
    });

    CROW_ROUTE(app, "/api/academic/<string>").methods("DELETE")([](std::string id) {
        if (currentSession.empty()) return crow::response(401, "{\"error\":\"Not logged in\"}");

        json users = loadUsers();
        json&amp; userData = users["users"][currentSession];
        userData["academic"].erase(std::remove_if(userData["academic"].begin(), userData["academic"].end(),
            [&amp;id](const json&amp; item) { return item["id"] == id; }), userData["academic"].end());
        saveUsers(users);
        json resp = {{"success", true}};
        return crow::response(200, resp.dump());
    });

    CROW_ROUTE(app, "/api/cocurricular").methods("POST")([](const crow::request&amp; req) {
        if (currentSession.empty()) return crow::response(401, "{\"error\":\"Not logged in\"}");

        auto body = json::parse(req.body);
        std::string name = body.value("name", "");
        if (name.empty() || !body.contains("hours")) {
            return crow::response(400, "{\"error\":\"Missing fields\"}");
        }

        json users = loadUsers();
        json&amp; userData = users["users"][currentSession];
        json newRecord = {{"id", generateId()}, {"name", name}, {"hours", body["hours"]}, {"achievement", body.value("achievement", "")}};
        userData["cocurricular"].push_back(newRecord);
        saveUsers(users);
        return crow::response(200, newRecord.dump());
    });

    CROW_ROUTE(app, "/api/cocurricular/<string>").methods("DELETE")([](std::string id) {
        if (currentSession.empty()) return crow::response(401, "{\"error\":\"Not logged in\"}");

        json users = loadUsers();
        json&amp; userData = users["users"][currentSession];
        userData["cocurricular"].erase(std::remove_if(userData["cocurricular"].begin(), userData["cocurricular"].end(),
            [&amp;id](const json&amp; item) { return item["id"] == id; }), userData["cocurricular"].end());
        saveUsers(users);
        json resp = {{"success", true}};
        return crow::response(200, resp.dump());
    });

    // CORS
    app.get_middleware<crow::CORSHandler>().origin("*");

    std::cout << "🚀 C++ Backend running on http://localhost:3000" << std::endl;
    std::cout << "📁 Data: " << DATA_FILE << std::endl;
    app.port(3000).multithreaded().run();

    return 0;
}

