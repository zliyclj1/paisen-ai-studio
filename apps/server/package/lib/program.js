"use strict";
/**
 * Copyright (c) Microsoft Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const server_1 = require("./server");
const snapshot = __importStar(require("./tools/snapshot"));
const common = __importStar(require("./tools/common"));
const screenshot = __importStar(require("./tools/screenshot"));
const console_1 = require("./resources/console");
const xiaohongshu = __importStar(require("./tools/xiaohongshu"));
const packageJSON = require('../package.json');
commander_1.program
    .version('Version ' + packageJSON.version)
    .name(packageJSON.name)
    .option('--headless', 'Run browser in headless mode, headed by default')
    .option('--vision', 'Run server that uses screenshots (Aria snapshots are used by default)')
    .action(async (options) => {
    const launchOptions = {
        headless: !!options.headless,
    };
    const tools = options.vision ? screenshotTools : snapshotTools;
    const server = new server_1.Server({
        name: 'Playwright',
        version: packageJSON.version,
        tools,
        resources,
    }, launchOptions);
    setupExitWatchdog(server);
    await server.start();
});
function setupExitWatchdog(server) {
    process.stdin.on('close', async () => {
        setTimeout(() => process.exit(0), 15000);
        await server?.stop();
        process.exit(0);
    });
}
const xiaohongshuTools = Object.values(xiaohongshu);
const commonTools = [
    common.pressKey,
    common.wait,
    common.pdf,
    common.close,
    ...xiaohongshuTools,
];
const snapshotTools = [
    common.navigate(true),
    common.goBack(true),
    common.goForward(true),
    snapshot.snapshot,
    snapshot.click,
    snapshot.hover,
    snapshot.type,
    ...commonTools,
];
const screenshotTools = [
    common.navigate(false),
    common.goBack(false),
    common.goForward(false),
    screenshot.screenshot,
    screenshot.moveMouse,
    screenshot.click,
    screenshot.drag,
    screenshot.type,
    ...commonTools,
];
const resources = [
    console_1.console,
];
commander_1.program.parse(process.argv);
