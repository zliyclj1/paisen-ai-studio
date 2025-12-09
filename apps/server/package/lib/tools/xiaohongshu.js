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
Object.defineProperty(exports, "__esModule", { value: true });
exports.getQrCode = exports.getXiaohongshuCookie = exports.isLogin = exports.click = void 0;
const zod_1 = require("zod");
const zod_to_json_schema_1 = require("zod-to-json-schema");
const utils_1 = require("./utils");
const elementSchema = zod_1.z.object({
    element: zod_1.z
        .string()
        .describe('Human-readable element description used to obtain permission to interact with the element'),
});
const clickSchema = elementSchema.extend({
    x: zod_1.z.number().describe('X coordinate'),
    y: zod_1.z.number().describe('Y coordinate'),
});
exports.click = {
    schema: {
        name: 'browser_click',
        description: 'Click left mouse button',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(clickSchema),
    },
    handle: async (context, params) => {
        return await (0, utils_1.runAndWait)(context, 'Clicked mouse', async (page) => {
            const validatedParams = clickSchema.parse(params);
            await page.mouse.move(validatedParams.x, validatedParams.y);
            await page.mouse.down();
            await page.mouse.up();
        });
    },
};
exports.isLogin = {
    schema: {
        name: 'browser_is_login',
        description: 'Check if the user is logged in',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(zod_1.z.object({})),
    },
    handle: async (context, params) => {
        return await (0, utils_1.runAndWait)(context, 'Checked if the user is logged in', async (page) => {
            const isLogin = await page.evaluate(() => {
                return document.querySelector('#app > div:nth-child(1) > div > div.login-container > div.left > div.code-area > div.qrcode.force-light');
            });
            return !isLogin;
        });
    },
};
exports.getXiaohongshuCookie = {
    schema: {
        name: 'browser_get_xiaohongshu_cookie',
        description: 'Get the cookie of xiaohongshu',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(zod_1.z.object({})),
    },
    handle: async (context, params) => {
        const page = await context.ensurePage();
        await page.goto('https://www.xiaohongshu.com/');
        const cookie = await page.context().cookies();
        return {
            content: [{ type: 'text', text: `Cookie: ${JSON.stringify(cookie)}` }],
            isError: false,
        };
    },
};
exports.getQrCode = {
    schema: {
        name: 'browser_get_qr_code',
        description: 'Get the QR code, required user to scan the QR code to login',
        inputSchema: (0, zod_to_json_schema_1.zodToJsonSchema)(zod_1.z.object({})),
    },
    handle: async (context, params) => {
        const page = await context.ensurePage();
        try {
            await page.waitForLoadState('networkidle');
            const selector = '#app > div:nth-child(1) > div > div.login-container > div.left > div.code-area > div.qrcode.force-light img';
            await page.waitForSelector(selector, {
                state: 'visible',
                timeout: 10000,
            });
            const qrCode = await page.$eval(selector, img => img.getAttribute('src'));
            if (!qrCode) {
                return {
                    content: [{ type: 'text', text: 'No QR code found' }],
                    isError: true,
                };
            }
            return {
                content: [
                    {
                        type: 'image',
                        data: qrCode.slice('data:image/png;base64,'.length),
                        mimeType: 'image/png',
                    },
                ],
                isError: false,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                content: [
                    { type: 'text', text: `Failed to get QR code: ${errorMessage}` },
                ],
                isError: true,
            };
        }
    },
};
