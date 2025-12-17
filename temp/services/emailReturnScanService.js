"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailReturnScanService = void 0;
var date_fns_1 = require("date-fns");
var buildUniqueKey = function (orderNumber, itemName, isoPurchaseDate) {
    return (orderNumber !== null && orderNumber !== void 0 ? orderNumber : "".concat(itemName, "::").concat(isoPurchaseDate)).toLowerCase();
};
exports.emailReturnScanService = {
    scan: function (_a) {
        return __awaiter(this, arguments, void 0, function (_b) {
            var existingKeys, createdReminders, sampleSubjects, skippedCount, reminders;
            var allowScan = _b.allowScan, accounts = _b.accounts, existingReminders = _b.existingReminders;
            return __generator(this, function (_c) {
                if (!allowScan) {
                    return [2 /*return*/, {
                            reminders: existingReminders,
                            summary: {
                                accountsScanned: 0,
                                createdCount: 0,
                                skippedCount: 0,
                                errors: ['Email scanning is disabled. Enable access to allow parsing return emails.'],
                                sampleSubjects: [],
                            },
                        }];
                }
                if (!accounts.length) {
                    return [2 /*return*/, {
                            reminders: existingReminders,
                            summary: {
                                accountsScanned: 0,
                                createdCount: 0,
                                skippedCount: 0,
                                errors: ['Add at least one email account to scan.'],
                                sampleSubjects: [],
                            },
                        }];
                }
                existingKeys = new Set(existingReminders.map(function (reminder) { return buildUniqueKey(reminder.orderNumber, reminder.itemName, reminder.purchaseDate); }));
                createdReminders = [];
                sampleSubjects = [];
                skippedCount = 0;
                accounts.forEach(function (account, index) {
                    var lowerAddress = account.address.toLowerCase();
                    var orderNumber = "EMAIL-".concat(lowerAddress);
                    var itemName = "Return label for ".concat(lowerAddress);
                    var purchaseDateIso = (0, date_fns_1.formatISO)((0, date_fns_1.addDays)(new Date(), -(index + 7)));
                    var returnDeadlineIso = (0, date_fns_1.formatISO)((0, date_fns_1.addDays)(new Date(), index + 14));
                    var uniqueKey = buildUniqueKey(orderNumber, itemName, purchaseDateIso);
                    if (existingKeys.has(uniqueKey)) {
                        skippedCount += 1;
                        return;
                    }
                    var reminder = {
                        id: "email-reminder-".concat(Date.now(), "-").concat(index),
                        retailer: 'Amazon',
                        orderNumber: orderNumber,
                        itemName: itemName,
                        purchaseDate: purchaseDateIso,
                        returnDeadline: returnDeadlineIso,
                        status: 'pending',
                        trackingNumber: undefined,
                        notes: account.label ? "Email account: ".concat(account.label) : "Email account: ".concat(account.address),
                        createdAt: (0, date_fns_1.formatISO)(new Date()),
                        updatedAt: (0, date_fns_1.formatISO)(new Date()),
                    };
                    var sampleSubject = "Your return label is ready for order ".concat(orderNumber.slice(-4));
                    sampleSubjects.push(sampleSubject);
                    createdReminders.push(reminder);
                    existingKeys.add(uniqueKey);
                });
                reminders = __spreadArray(__spreadArray([], createdReminders, true), existingReminders, true).sort(function (a, b) {
                    return a.returnDeadline.localeCompare(b.returnDeadline);
                });
                return [2 /*return*/, {
                        reminders: reminders,
                        summary: {
                            accountsScanned: accounts.length,
                            createdCount: createdReminders.length,
                            skippedCount: skippedCount,
                            errors: [],
                            sampleSubjects: sampleSubjects,
                        },
                    }];
            });
        });
    },
};
