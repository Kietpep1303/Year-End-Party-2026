export enum ErrorCode {
    // =========================================================================
    // PARTICIPANTS MODULE (1001-1099)
    // =========================================================================

    // --- Domain: Participants (1001-1049) ---
    PARTICIPANT_ROSTER_INVALID = 1001,
    PARTICIPANT_NOT_FOUND = 1002,
    PARTICIPANT_CODE_EXISTS = 1003,

    // --- Service: Participants (1050-1099) ---
    GET_LIST_OF_PARTICIPANTS_SERVICE = 1050,
    REPLACE_PARTICIPANTS_SERVICE = 1051,
    CREATE_PARTICIPANT_SERVICE = 1052,
    EDIT_PARTICIPANT_SERVICE = 1053,

    // =========================================================================
    // PRIZES MODULE (1101-1199)
    // =========================================================================

    // --- Domain: Prizes (1101-1149) ---
    PRIZE_NOT_FOUND = 1101,

    // --- Service: Prizes (1150-1199) ---
    GET_LIST_OF_PRIZES_SERVICE = 1150,
    EDIT_PRIZE_SERVICE = 1151,

    // =========================================================================
    // SETTINGS MODULE (1201-1299)
    // =========================================================================

    // --- Domain: Settings (1201-1249) ---
    SETTINGS_NUMBER_RANGE_INVALID = 1201,

    // --- Service: Settings (1250-1299) ---
    GET_SETTINGS_SERVICE = 1250,
    EDIT_SETTINGS_SERVICE = 1251,
    RESET_SETTINGS_SERVICE = 1252,

    // =========================================================================
    // DRAWS MODULE (1301-1399)
    // =========================================================================

    // --- Domain: Draws (1301-1349) ---
    DRAW_BOARD_NOT_FOUND = 1301,
    DRAW_BOARD_HIDDEN = 1302,
    DRAW_REROLL_IN_PROGRESS = 1303,
    DRAW_REROLL_PHASE_INVALID = 1304,
    DRAW_CELL_NOT_REVEALED = 1305,
    DRAW_NOT_ENOUGH_PARTICIPANTS = 1306,
    DRAW_CELL_NOT_FOUND = 1307,
    DRAW_SHOW_RUNNING = 1308,

    // --- Service: Draws (1350-1399) ---
    GET_LIVE_STATE_SERVICE = 1350,
    CREATE_BOARD_SERVICE = 1351,
    RESET_DRAWS_SERVICE = 1352,
    EDIT_STAGE_SERVICE = 1353,
    CREATE_REROLL_SERVICE = 1354,
    STOP_REROLL_SERVICE = 1355,
    FINISH_REROLL_SERVICE = 1356,
    REVEAL_NEXT_CELL_SERVICE = 1357,
    HOLD_FIRE_SERVICE = 1358,
    GET_DRAW_RESULTS_SERVICE = 1359,

    // =========================================================================
    // DTO VALIDATION
    // =========================================================================
    DTO_VALIDATION_ERROR = 8001,

    IS_NOT_EMPTY_ERROR = 8100,
    IS_STRING_ERROR = 8101,
    IS_NUMBER_ERROR = 8102,
    IS_BOOLEAN_ERROR = 8103,
    IS_ARRAY_ERROR = 8104,
    IS_OBJECT_ERROR = 8105,
    IS_DATE_ERROR = 8106,
    IS_EMAIL_ERROR = 8107,
    IS_URL_ERROR = 8108,
    IS_IP_ERROR = 8109,
    IS_INT_ERROR = 8110,
    IS_ENUM_ERROR = 8111,
    MIN_LENGTH_ERROR = 8112,
    MAX_LENGTH_ERROR = 8113,
    MIN_ERROR = 8114,
    MAX_ERROR = 8115,
    MATCHES_ERROR = 8116,
    IS_STRONG_PASSWORD_ERROR = 8117,
    WHITELISTED_ERROR = 8118,
    IS_UUID_ERROR = 8119,
    IS_DATE_STRING_ERROR = 8120,
    IS_IN_ERROR = 8121,
    NESTED_VALIDATION_ERROR = 8122,
    ARRAY_MAX_SIZE_ERROR = 8123,
    ARRAY_UNIQUE_ERROR = 8124,
    ARRAY_MIN_SIZE_ERROR = 8125,
    UNKNOWN_CONSTRAINT_ERROR = 8199,

    // =========================================================================
    // COMMON
    // =========================================================================
    DB_CONNECTION_ERROR = 9001,
    RACE_CONDITION_ERROR = 9002,
    DB_QUERY_ERROR = 9003,
    HTTP_EXCEPTION = 9901,
    BATCH_ERROR = 9902,
    UNKNOWN_ERROR = 9999,
}
