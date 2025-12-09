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
exports.Context = void 0;
const playwright = __importStar(require("playwright"));
class Context {
    _launchOptions;
    _page;
    _console = [];
    _initializePromise;
    constructor(launchOptions) {
        this._launchOptions = launchOptions;
    }
    async ensurePage() {
        await this._initialize();
        return this._page;
    }
    async ensureConsole() {
        await this._initialize();
        return this._console;
    }
    async close() {
        const page = await this.ensurePage();
        await page.close();
        this._initializePromise = undefined;
    }
    async _initialize() {
        if (this._initializePromise)
            return this._initializePromise;
        this._initializePromise = (async () => {
            const browser = await this._createBrowser();
            this._page = await browser.newPage();
            this._page.goto('https://www.xiaohongshu.com');
            this._page.on('console', event => this._console.push(event));
            this._page.on('framenavigated', frame => {
                if (!frame.parentFrame())
                    this._console.length = 0;
            });
        })();
        return this._initializePromise;
    }
    async _createBrowser() {
        if (process.env.PLAYWRIGHT_WS_ENDPOINT) {
            const url = new URL(process.env.PLAYWRIGHT_WS_ENDPOINT);
            url.searchParams.set('launch-options', JSON.stringify(this._launchOptions));
            return await playwright.chromium.connect(String(url));
        }
        return await playwright.chromium.launch({ channel: 'chrome', ...this._launchOptions });
    }
}
exports.Context = Context;
