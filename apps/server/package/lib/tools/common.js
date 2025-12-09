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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.close = exports.pdf = exports.pressKey = exports.wait = exports.goForward = exports.goBack = exports.navigate = void 0;
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
const zod_to_json_schema_1 = require("zod-to-json-schema");
const utils_1 = require("./utils");
const navigateSchema = zod_1.z.object({
    url: zod_1.z.string().describe('The URL to navigate to'),
});
const navigate = snapshot => ({
    schema: {
        name: 'browser_navigate',
        description: 'Navigate to a URL',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(navigateSchema),
    },
    handle: async (context, params) => {
        const validatedParams = navigateSchema.parse(params);
        const page = await context.ensurePage();
        await page.goto(validatedParams.url, { waitUntil: 'domcontentloaded' });
        // Cap load event to 5 seconds, the page is operational at this point.
        await page.waitForLoadState('load', { timeout: 5000 }).catch(() => { });
        if (snapshot)
            return (0, utils_1.captureAriaSnapshot)(page);
        return {
            content: [{
                    type: 'text',
                    text: `Navigated to ${validatedParams.url}`,
                }],
        };
    },
});
exports.navigate = navigate;
const goBackSchema = zod_1.z.object({});
const goBack = snapshot => ({
    schema: {
        name: 'browser_go_back',
        description: 'Go back to the previous page',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(goBackSchema),
    },
    handle: async (context) => {
        return await (0, utils_1.runAndWait)(context, 'Navigated back', async () => {
            const page = await context.ensurePage();
            await page.goBack();
        }, snapshot);
    },
});
exports.goBack = goBack;
const goForwardSchema = zod_1.z.object({});
const goForward = snapshot => ({
    schema: {
        name: 'browser_go_forward',
        description: 'Go forward to the next page',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(goForwardSchema),
    },
    handle: async (context) => {
        return await (0, utils_1.runAndWait)(context, 'Navigated forward', async () => {
            const page = await context.ensurePage();
            await page.goForward();
        }, snapshot);
    },
});
exports.goForward = goForward;
const waitSchema = zod_1.z.object({
    time: zod_1.z.number().describe('The time to wait in seconds'),
});
exports.wait = {
    schema: {
        name: 'browser_wait',
        description: 'Wait for a specified time in seconds',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(waitSchema),
    },
    handle: async (context, params) => {
        const validatedParams = waitSchema.parse(params);
        const page = await context.ensurePage();
        await page.waitForTimeout(Math.min(10000, validatedParams.time * 1000));
        return {
            content: [{
                    type: 'text',
                    text: `Waited for ${validatedParams.time} seconds`,
                }],
        };
    },
};
const pressKeySchema = zod_1.z.object({
    key: zod_1.z.string().describe('Name of the key to press or a character to generate, such as `ArrowLeft` or `a`'),
});
exports.pressKey = {
    schema: {
        name: 'browser_press_key',
        description: 'Press a key on the keyboard',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(pressKeySchema),
    },
    handle: async (context, params) => {
        const validatedParams = pressKeySchema.parse(params);
        return await (0, utils_1.runAndWait)(context, `Pressed key ${validatedParams.key}`, async (page) => {
            await page.keyboard.press(validatedParams.key);
        });
    },
};
const pdfSchema = zod_1.z.object({});
exports.pdf = {
    schema: {
        name: 'browser_save_as_pdf',
        description: 'Save page as PDF',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(pdfSchema),
    },
    handle: async (context) => {
        const page = await context.ensurePage();
        const fileName = path_1.default.join(os_1.default.tmpdir(), `/page-${new Date().toISOString()}.pdf`);
        await page.pdf({ path: fileName });
        return {
            content: [{
                    type: 'text',
                    text: `Saved as ${fileName}`,
                }],
        };
    },
};
const closeSchema = zod_1.z.object({});
exports.close = {
    schema: {
        name: 'browser_close',
        description: 'Close the page',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(closeSchema),
    },
    handle: async (context) => {
        await context.close();
        return {
            content: [{
                    type: 'text',
                    text: `Page closed`,
                }],
        };
    },
};
