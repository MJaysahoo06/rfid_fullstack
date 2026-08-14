#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <ESP8266WebServer.h>
#include <FS.h>
#include <SPI.h>
#include <MFRC522.h>
#include <WiFiUdp.h>
#include <NTPClient.h>
#include <ArduinoJson.h>

#define SS_PIN D4
#define RST_PIN D3

MFRC522 rfid(SS_PIN, RST_PIN);
MFRC522::MIFARE_Key key;

const char* ssid = "One Plus Nord 3 5g";
const char* password = "Juju@910";

const char* serverUrl =
"http://10.44.10.226:3000";

String DEVICE_ID = "ESP32_BH1";

String DEVICE_TOKEN =
"d74cfdde-56dc-45d9-a65c-08ed06f8c13d";

ESP8266WebServer server(80);

WiFiUDP ntpUDP;

NTPClient timeClient(
    ntpUDP,
    "pool.ntp.org",
    19800
);

#define STUDENTS_FILE "/students.txt"
#define BLOCKS_FILE "/blocks.txt"
#define ATTENDANCE_FILE "/attendance.txt"

bool enrollmentMode = false;
bool writeMode = false;
unsigned long lastUpload = 0;
unsigned long lastStudentSync = 0;
unsigned long lastBlockSync = 0;

String pendingRegNo = "";

// =====================================
// WIFI
// =====================================
void connectWiFi() {

    Serial.println();
    Serial.println("================================");
    Serial.println("Connecting WiFi");
    Serial.println("================================");

    WiFi.begin(ssid, password);

    unsigned long startAttempt =
        millis();

    while (

        WiFi.status() != WL_CONNECTED &&

        millis() - startAttempt < 15000

    ) {

        delay(500);

        Serial.print(".");
    }

    Serial.println();
    Serial.println();

    if (
        WiFi.status() == WL_CONNECTED
    ) {

        Serial.println("================================");
        Serial.println("WiFi Connected");
        Serial.println("================================");

        Serial.print("ESP IP: ");

        Serial.println(
            WiFi.localIP()
        );

        Serial.println("================================");

    } else {

        Serial.println("================================");
        Serial.println("WiFi Connection Failed");
        Serial.println("Starting Offline Mode");
        Serial.println("================================");
    }
}

// =====================================
// MAINTAIN WIFI
// =====================================
void maintainWiFi() {

    static unsigned long lastReconnect = 0;

    static bool wasDisconnected = false;

    if (
        WiFi.status() == WL_CONNECTED
    ) {

        if (wasDisconnected) {

            Serial.println();

            Serial.println("================================");
            Serial.println("WiFi Reconnected");
            Serial.println("================================");

            Serial.print("ESP IP: ");

            Serial.println(
                WiFi.localIP()
            );

            Serial.println("================================");

            wasDisconnected = false;
        }

        return;
    }

    wasDisconnected = true;

    if (
        millis() - lastReconnect < 10000
    ) {
        return;
    }

    lastReconnect = millis();

    Serial.println();

    Serial.println(
        "WiFi Lost Reconnecting..."
    );

    WiFi.disconnect(false);

    WiFi.begin(
        ssid,
        password
    );
}

// =====================================
// SYNC STUDENTS
// =====================================
void syncStudents() {

    if (
        WiFi.status() != WL_CONNECTED
    ) {
        return;
    }

    WiFiClient client;

    HTTPClient http;

    String url =
        String(serverUrl) +
        "/api/sync/students";

    http.begin(client, url);

    http.addHeader(
        "device-id",
        DEVICE_ID
    );

    http.addHeader(
        "device-token",
        DEVICE_TOKEN
    );

    int httpCode = http.GET();

    Serial.println();
    Serial.println("================================");
    Serial.println("SYNCING STUDENTS");
    Serial.println("================================");

    Serial.print(
        "HTTP CODE: "
    );

    Serial.println(httpCode);

    if (httpCode == 200) {

        DynamicJsonDocument doc(1024);

        DeserializationError error =
            deserializeJson(
                doc,
                http.getString()
            );

        if (error) {

            Serial.println(
                "Student JSON Error"
            );

            http.end();

            return;
        }

        File file =
            SPIFFS.open(
                STUDENTS_FILE,
                "w"
            );

        JsonArray students =
            doc["students"];

        int count = 0;

        for (JsonObject s : students) {

            String reg_no =
                s["reg_no"];

            file.println(reg_no);

            count++;

            yield();
        }

        file.close();

        Serial.print(
            "Students Stored: "
        );

        Serial.println(count);

        Serial.println(
            "Students Synced Successfully"
        );
    }

    else {

        Serial.println(
            "Student Sync Failed"
        );
    }

    Serial.println("================================");

    http.end();

    yield();

    delay(50);
}

// =====================================
// SYNC BLOCKS
// =====================================
void syncBlocks() {

    if (
        WiFi.status() != WL_CONNECTED
    ) {
        return;
    }

    WiFiClient client;

    HTTPClient http;

    String url =
        String(serverUrl) +
        "/api/sync/blocked-meals";

    http.begin(client, url);

    http.addHeader(
        "device-id",
        DEVICE_ID
    );

    http.addHeader(
        "device-token",
        DEVICE_TOKEN
    );

    int httpCode = http.GET();

    Serial.println();
    Serial.println("================================");
    Serial.println("SYNCING BLOCKED MEALS");
    Serial.println("================================");

    Serial.print(
        "HTTP CODE: "
    );

    Serial.println(httpCode);

    if (httpCode == 200) {

        DynamicJsonDocument doc(1024);

        DeserializationError error =
            deserializeJson(
                doc,
                http.getString()
            );

        if (error) {

            Serial.println(
                "Block JSON Error"
            );

            http.end();

            return;
        }

        File file =
            SPIFFS.open(
                BLOCKS_FILE,
                "w"
            );

        JsonArray blocks =
            doc["blocked_meals"];

        int count = 0;

        for (JsonObject b : blocks) {

            String reg_no =
                b["reg_no"];

            String meal_type =
                b["meal_type"];

            file.println(
                reg_no + "|" +
                meal_type
            );

            count++;

            yield();
        }

        file.close();

        Serial.print(
            "Blocked Meals Stored: "
        );

        Serial.println(count);

        Serial.println(
            "Blocked Meals Synced Successfully"
        );
    }

    else {

        Serial.println(
            "Block Sync Failed"
        );
    }

    Serial.println("================================");

    http.end();

    yield();

    delay(50);
}

// =====================================
// VALID STUDENT
// =====================================
bool isValidStudent(
    String reg_no
) {

    File file =
        SPIFFS.open(
            STUDENTS_FILE,
            "r"
        );

    if (!file) {
        return false;
    }

    while (file.available()) {

        String line =
            file.readStringUntil('\n');

        line.trim();

        if (line == reg_no) {

            file.close();

            return true;
        }
    }

    file.close();

    return false;
}

// =====================================
// BLOCK CHECK
// =====================================
bool isBlocked(
    String reg_no,
    String meal_type
) {

    File file =
        SPIFFS.open(
            BLOCKS_FILE,
            "r"
        );

    if (!file) {
        return false;
    }

    while (file.available()) {

        String line =
            file.readStringUntil('\n');

        line.trim();

        int sep =
            line.indexOf('|');

        String storedReg =
            line.substring(0, sep);

        String storedMeal =
            line.substring(sep + 1);

        if (
            storedReg == reg_no &&
            storedMeal == meal_type
        ) {

            file.close();

            return true;
        }
    }

    file.close();

    return false;
}

// =====================================
// DUPLICATE CHECK
// =====================================
    bool alreadyMarked(
        String reg_no,
        String meal_type
    ) {

    File file =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "r"
        );

    if (!file) {
        return false;
    }

    String today =
        String(
            timeClient.getEpochTime()
            / 86400
        );

    while (file.available()) {

        String line =
            file.readStringUntil('\n');

        line.trim();

        int first =
            line.indexOf('|');

        int second =
            line.indexOf(
                '|',
                first + 1
            );

        int third =
            line.indexOf(
                '|',
                second + 1
            );

        int fourth =
            line.lastIndexOf('|');

        if (
            first == -1 ||
            second == -1 ||
            third == -1 ||
            fourth == -1
        ) {
            continue;
        }

        String storedReg =
            line.substring(
                0,
                first
            );

        String storedMeal =
            line.substring(
                first + 1,
                second
            );

        String storedDay =
            line.substring(
                third + 1,
                fourth
            );

        if (
            storedReg == reg_no &&
            storedMeal == meal_type &&
            storedDay == today
        ) {

            file.close();

            return true;
        }
    }

    file.close();

    return false;
}

// =====================================
// CURRENT MEAL
// =====================================
String getCurrentMeal() {


    int hour =
        timeClient.getHours();

    int minute =
        timeClient.getMinutes();

    int currentTime =
        hour * 60 + minute;

    if (
        currentTime >= 420 &&
        currentTime <= 555
    ) {
        return "breakfast";
    }

    if (
        currentTime >= 570 &&
        currentTime <= 870
    ) {
        return "lunch";
    }

    if (
        currentTime >= 1020 &&
        currentTime <= 1140
    ) {
        return "snacks";
    }

    if (
        currentTime >= 1230 &&
        currentTime <= 1380
    ) {
        return "dinner";
    }

    return "";
}

// =====================================
// SAVE ATTENDANCE
// =====================================
void saveAttendance(
    String reg_no,
    String meal_type
) {

    File file =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "a"
        );

    unsigned long timestamp =
        timeClient.getEpochTime();

    String day =
        String(timestamp / 86400);

    file.println(

    reg_no + "|" +

    meal_type + "|" +

    String(timestamp) + "|" +

    day + "|" +

    "0"
);

    file.close();

    Serial.println(
        "Attendance Saved"
    );
}

// =====================================
// 
// =====================================
void uploadPendingAttendance() {

    if (
        WiFi.status() != WL_CONNECTED
    ) {

        Serial.println(
            "WiFi Not Connected"
        );

        return;
    }

    if (
        !SPIFFS.exists(
            ATTENDANCE_FILE
        )
    ) {

        Serial.println(
            "No Attendance File"
        );

        return;
    }

    File file =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "r"
        );

    if (!file) {

        Serial.println(
            "Attendance File Open Failed"
        );

        return;
    }

    DynamicJsonDocument doc(2048);

    JsonArray arr =
        doc.to<JsonArray>();

    while (file.available()) {

        String line =
            file.readStringUntil('\n');

        line.trim();

        if (line.length() == 0) {
            continue;
        }

        int first =
            line.indexOf('|');

        int second =
            line.indexOf(
                '|',
                first + 1
            );

        if (
            first == -1 ||
            second == -1
        ) {
            continue;
        }

        String reg_no =
            line.substring(
                0,
                first
            );

        String meal_type =
            line.substring(
                first + 1,
                second
            );

        int third =
        line.indexOf(
            '|',
            second + 1
        );

        int fourth =
        line.lastIndexOf('|');

        if (
            third == -1 ||
            fourth == -1
        ) {
            continue;
        }

        String timestamp =
        line.substring(
            second + 1,
            third
        );

        String uploaded =
        line.substring(
            fourth + 1
        );

        uploaded.trim();

        if (uploaded == "1") {
            continue;
        }

        JsonObject obj =
            arr.createNestedObject();

        obj["reg_no"] =
            reg_no;

        obj["meal_type"] =
            meal_type;

        obj["date"] =
            timestamp;

        yield();
    }

    file.close();

    if (arr.size() == 0) {

        Serial.println(
            "No Attendance To Upload"
        );

        return;
    }

    WiFiClient client;

    HTTPClient http;

    String url =
    String(serverUrl) +
    "/api/sync/attendance";

    http.begin(client, url);

    http.addHeader(
    "device-id",
    DEVICE_ID
    );

    http.addHeader(
        "device-token",
        DEVICE_TOKEN
    );

    http.addHeader(
        "Content-Type",
        "application/json"
    );

    String body;

    serializeJson(
        arr,
        body
    );

    int httpCode =
        http.POST(body);

    Serial.print(
        "Upload Code: "
    );

    Serial.println(httpCode);

    if (httpCode == 200) {

    Serial.println(
        "Attendance Uploaded"
    );

    File readFile =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "r"
        );

    String updatedData = "";

    while (readFile.available()) {

        String line =
            readFile.readStringUntil('\n');

        line.trim();

        if (line.endsWith("|0")) {

            line.remove(
                line.length() - 1
            );

            line += "1";
        }

        updatedData += line + "\n";
    }

    readFile.close();

    File writeFile =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "w"
        );

    writeFile.print(
        updatedData
    );

    writeFile.close();
}
    else {

        Serial.println(
            "Upload Failed"
        );
    }

    http.end();
}

// =====================================
// UID
// =====================================
String getCardUID() {

    String uid = "";

    for (
        byte i = 0;
        i < rfid.uid.size;
        i++
    ) {

        uid +=
            String(
                rfid.uid.uidByte[i],
                HEX
            );
    }

    uid.toUpperCase();

    return uid;
}

// =====================================
// SEND UID
// =====================================
void sendScannedUID(
    String uid
) {

    if (
        WiFi.status() != WL_CONNECTED
    ) {
        return;
    }

    WiFiClient client;

    HTTPClient http;

    String url =

        String(serverUrl) +

        "/api/rfid/receive-scan";

    http.begin(client, url);

    http.addHeader(
        "Content-Type",
        "application/json"
    );

    String body =

        "{"

        "\"device_id\":\"" +
        DEVICE_ID +

        "\","

        "\"uid\":\"" +
        uid +

        "\""

        "}";

    int httpCode =
        http.POST(body);

    Serial.print(
        "UID Sent HTTP Code: "
    );

    Serial.println(httpCode);

    http.end();
}

// =====================================
// START ENROLLMENT
// =====================================
void handleStartEnrollment() {

    enrollmentMode = true;

    Serial.println();
    Serial.println(
        "Enrollment Mode Started"
    );

    server.send(
        200,
        "text/plain",
        "Enrollment Started"
    );
}

// =====================================
// WRITE CARD
// =====================================
void handleWriteCard() {

    if (
        !server.hasArg("reg_no")
    ) {

        server.send(
            400,
            "text/plain",
            "reg_no required"
        );

        return;
    }

    pendingRegNo =
        server.arg("reg_no");

    writeMode = true;

    Serial.println();
    Serial.println(
        "Write Mode Enabled"
    );

    Serial.print(
        "Pending Reg No: "
    );

    Serial.println(
        pendingRegNo
    );

    server.send(
        200,
        "text/plain",
        "Tap Card"
    );
}

// =====================================
// ADD STUDENT
// =====================================
void handleAddStudent() {

    if (
        !server.hasArg("reg_no")
    ) {

        server.send(
            400,
            "text/plain",
            "reg_no required"
        );

        return;
    }

    String reg_no =
        server.arg("reg_no");

    if (
        isValidStudent(reg_no)
    ) {

        server.send(
            200,
            "text/plain",
            "Already Exists"
        );

        return;
    }

    File file =
        SPIFFS.open(
            STUDENTS_FILE,
            "a"
        );

    file.println(reg_no);

    file.close();

    Serial.println();
    Serial.println(
        "Student Added"
    );

    Serial.print(
        "REG NO: "
    );

    Serial.println(reg_no);

    server.send(
        200,
        "text/plain",
        "Student Added"
    );
}

// =====================================
// ADD BLOCK
// =====================================
void handleAddBlock() {

    if (
        !server.hasArg("reg_no") ||
        !server.hasArg("meal_type")
    ) {

        server.send(
            400,
            "text/plain",
            "Missing Params"
        );

        return;
    }

    String reg_no =
        server.arg("reg_no");

    String meal_type =
        server.arg("meal_type");

    File file =
        SPIFFS.open(
            BLOCKS_FILE,
            "a"
        );

    file.println(
        reg_no + "|" +
        meal_type
    );

    file.close();

    Serial.println(
        "Block Added"
    );

    server.send(
        200,
        "text/plain",
        "Block Added"
    );
}

// =====================================
// CLEAR ATTENDANCE
// =====================================
void clearAttendance() {

    SPIFFS.remove(
        ATTENDANCE_FILE
    );

    Serial.println(
        "Attendance Cleared"
    );

    server.send(
        200,
        "text/plain",
        "Attendance Cleared"
    );
}

// ===================================
// 
// ===================================

void handleAddAttendance() {

    if (
        !server.hasArg("reg_no") ||
        !server.hasArg("meal_type")
    ) {

        server.send(
            400,
            "text/plain",
            "Missing Params"
        );

        return;
    }

    String reg_no =
        server.arg("reg_no");

    String meal_type =
        server.arg("meal_type");

    if (
    !isValidStudent(reg_no)
    ) {
    server.send(
        400,
        "text/plain",
        "Invalid Student"
    );
    return;
    }

    if (
        alreadyMarked(
            reg_no,
            meal_type
        )
    ) {

        server.send(
            400,
            "text/plain",
            "Already Marked"
        );

        return;
    }

    saveAttendance(
        reg_no,
        meal_type
    );

    Serial.println(
        "Admin Attendance Added"
    );

    server.send(
        200,
        "text/plain",
        "Attendance Stored"
    );
}

// =====================================
// 
// =====================================

void handleStudents() {

    if (
        !SPIFFS.exists(
            STUDENTS_FILE
        )
    ) {

        server.send(
            200,
            "text/plain",
            ""
        );

        return;
    }

    File file =
        SPIFFS.open(
            STUDENTS_FILE,
            "r"
        );

    if (!file) {

        server.send(
            200,
            "text/plain",
            ""
        );

        return;
    }

    String data = "";

    while (file.available()) {

        data +=
            file.readStringUntil('\n');

        data += "\n";

        yield();
    }

    file.close();

    server.send(
        200,
        "text/plain",
        data
    );
}

// =====================================
// LIVE DATA
// =====================================
void handleLiveData() {

    if (
        !SPIFFS.exists(
            ATTENDANCE_FILE
        )
    ) {

        server.send(
            200,
            "text/plain",
            ""
        );

        return;
    }

    File file =
        SPIFFS.open(
            ATTENDANCE_FILE,
            "r"
        );

    if (!file) {

        server.send(
            200,
            "text/plain",
            ""
        );

        return;
    }

    String data = "";

    while (file.available()) {

        data +=
            file.readStringUntil('\n');

        data += "\n";

        yield();
    }

    file.close();

    server.send(
        200,
        "text/plain",
        data
    );
}

// =====================================
// RFID
// =====================================
void handleRFID() {

    if (
        !rfid.PICC_IsNewCardPresent()
    ) {
        return;
    }

    if (
        !rfid.PICC_ReadCardSerial()
    ) {
        return;
    }

    bool cleanupNeeded = true;

    // =====================================
    // ENROLLMENT
    // =====================================
    if (enrollmentMode) {

        String uid =
            getCardUID();

        Serial.println();
        Serial.println("================================");
        Serial.println("RFID UID SCANNED");
        Serial.println("================================");

        Serial.print("UID: ");

        Serial.println(uid);

        sendScannedUID(uid);

        enrollmentMode = false;
    }

    // =====================================
    // WRITE RFID
    // =====================================
    else if (writeMode) {

        byte block = 4;

        byte dataBlock[16];

        memset(dataBlock, 32, 16);

        for (
            int i = 0;
            i < pendingRegNo.length() &&
            i < 16;
            i++
        ) {

            dataBlock[i] =
                pendingRegNo[i];
        }

        MFRC522::StatusCode status;

        status =
            rfid.PCD_Authenticate(

                MFRC522::PICC_CMD_MF_AUTH_KEY_A,

                block,

                &key,

                &(rfid.uid)
            );

        if (
            status ==
            MFRC522::STATUS_OK
        ) {

            status =
                rfid.MIFARE_Write(

                    block,

                    dataBlock,

                    16
                );

            if (
                status ==
                MFRC522::STATUS_OK
            ) {

                Serial.println();
                Serial.println("================================");
                Serial.println("RFID CARD WRITTEN");
                Serial.println("================================");

                Serial.print("REG NO: ");

                Serial.println(
                    pendingRegNo
                );

                writeMode = false;

                pendingRegNo = "";
            }

            else {

                Serial.println(
                    "RFID Write"
                );
            }
        }

        else {

            Serial.println(
                "Write Auth Failed"
            );
        }
    }

    // =====================================
    // NORMAL ATTENDANCE
    // =====================================
    else {

        byte block = 4;

        byte buffer[18];

        byte size = sizeof(buffer);

        MFRC522::StatusCode status;

        status =
            rfid.PCD_Authenticate(

                MFRC522::PICC_CMD_MF_AUTH_KEY_A,

                block,

                &key,

                &(rfid.uid)
            );

        if (
            status ==
            MFRC522::STATUS_OK
        ) {

            status =
                rfid.MIFARE_Read(
                    block,
                    buffer,
                    &size
                );

            if (
                status ==
                MFRC522::STATUS_OK
            ) {

                String reg_no = "";

                for (
                    int i = 0;
                    i < 16;
                    i++
                ) {

                    if (
                        buffer[i] != 32
                    ) {

                        reg_no +=
                            (char)buffer[i];
                    }
                }

                reg_no.trim();

                String uid =
                    getCardUID();

                Serial.println();
                Serial.println("================================");
                Serial.println("RFID CARD SCANNED");
                Serial.println("================================");

                Serial.print("UID: ");

                Serial.println(uid);

                Serial.print("REG NO: ");

                Serial.println(reg_no);

                if (
                    !isValidStudent(reg_no)
                ) {

                    Serial.println(
                        "Invalid Student"
                    );
                }

                else {

                    String meal_type =
                        getCurrentMeal();

                    if (meal_type == "") {

                        Serial.println(
                            "Meal Session Closed"
                        );
                    }

                    else if (

                        isBlocked(
                            reg_no,
                            meal_type
                        )
                    ) {

                        Serial.println(
                            "Meal Blocked"
                        );
                    }

                    else if (

                        alreadyMarked(
                            reg_no,
                            meal_type
                        )
                    ) {

                        Serial.println(
                            "Food Already Taken"
                        );
                    }

                    else {

                        saveAttendance(
                            reg_no,
                            meal_type
                        );

                        Serial.println(
                            "Attendance Marked"
                        );
                    }
                }
            }

            else {

                Serial.println(
                    "Read Failed"
                );
            }
        }

        else {

            Serial.println(
                "Read Auth Failed"
            );
        }
    }

    if (cleanupNeeded) {

        rfid.PICC_HaltA();

        rfid.PCD_StopCrypto1();

        delay(300);
    }
}
// =====================================
// SETUP
// =====================================
void setup() {

    Serial.begin(115200);

    delay(1000);

    Serial.println();
    Serial.println("================================");
    Serial.println("ESP32 BOOTING");
    Serial.println("================================");

    Serial.print("Reset Reason: ");

    Serial.println(
        ESP.getResetReason()
    );

    SPI.begin();

    rfid.PCD_Init();
    Serial.println();
    Serial.println("================================");
    Serial.println("RFID READER INITIALIZED");
    Serial.println("================================");

    rfid.PCD_DumpVersionToSerial();

    if (!SPIFFS.begin()) {

    Serial.println();
    Serial.println("================================");
    Serial.println("SPIFFS FAILED");
    Serial.println("Formatting SPIFFS...");
    Serial.println("================================");

    SPIFFS.format();

    if (!SPIFFS.begin()) {

        Serial.println(
            "SPIFFS MOUNT FAILED AGAIN"
        );

    } else {

        Serial.println(
            "SPIFFS FORMATTED & MOUNTED"
        );
    }

} else {

    Serial.println();
    Serial.println("================================");
    Serial.println("SPIFFS OK");
    Serial.println("================================");
}

    for (
        byte i = 0;
        i < 6;
        i++
    ) {

        key.keyByte[i] = 0xFF;
    }

    connectWiFi();

timeClient.begin();

Serial.println();
Serial.println("================================");
Serial.println("TIME CLIENT INITIALIZED");
Serial.println("================================");


syncStudents();

syncBlocks();

    server.on(
        "/live-data",
        handleLiveData
    );

    server.on(
        "/start-enrollment",
        handleStartEnrollment
    );

    server.on(
        "/write-card",
        handleWriteCard
    );

    server.on(
        "/add-student",
        handleAddStudent
    );

    server.on(
        "/add-block",
        handleAddBlock
    );

    server.on(
        "/clear-attendance",
        clearAttendance
    );

    server.on(
    "/add-attendance",
    handleAddAttendance
    );

    server.on(
    "/students",
    handleStudents
    );

    server.begin();

    Serial.println();
    Serial.println("================================");
    Serial.println("ESP32 SERVER STARTED");
    Serial.println("================================");

    Serial.println("System Ready");

    Serial.println("================================");
}

// =====================================
// LOOP
// =====================================
void loop() {

    maintainWiFi();
    server.handleClient();
    
    if (
        WiFi.status() == WL_CONNECTED
    ) {

        timeClient.update();
    }
    
    handleRFID();

    if (

        millis() - lastUpload >

        300000

    ) {

        uploadPendingAttendance();

        lastUpload = millis();
    }
    if (

        millis() - lastStudentSync >

        3600000

    ) {

        syncStudents();

        lastStudentSync = millis();
    }
    if (

        millis() - lastBlockSync >

        300000

    ) {

        syncBlocks();

        lastBlockSync = millis();
    }

    yield();

    delay(1);
}