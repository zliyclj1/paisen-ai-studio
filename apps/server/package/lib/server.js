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
exports.Server = void 0;
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const context_1 = require("./context");
class Server {
    _server;
    _tools;
    _page;
    _context;
    constructor(options, launchOptions) {
        const { name, version, tools, resources } = options;
        this._context = new context_1.Context(launchOptions);
        this._server = new index_js_1.Server({ name, version }, {
            capabilities: {
                tools: {},
                resources: {},
            }
        });
        this._tools = tools;
        this._server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => {
            return { tools: tools.map(tool => tool.schema) };
        });
        this._server.setRequestHandler(types_js_1.ListResourcesRequestSchema, async () => {
            return { resources: resources.map(resource => resource.schema) };
        });
        this._server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
            const tool = this._tools.find(tool => tool.schema.name === request.params.name);
            if (!tool) {
                return {
                    content: [{ type: 'text', text: `Tool "${request.params.name}" not found` }],
                    isError: true,
                };
            }
            try {
                const result = await tool.handle(this._context, request.params.arguments);
                return result;
            }
            catch (error) {
                return {
                    content: [{ type: 'text', text: String(error) }],
                    isError: true,
                };
            }
        });
        this._server.setRequestHandler(types_js_1.ReadResourceRequestSchema, async (request) => {
            const resource = resources.find(resource => resource.schema.uri === request.params.uri);
            if (!resource)
                return { contents: [] };
            const contents = await resource.read(this._context, request.params.uri);
            return { contents };
        });
    }
    async start() {
        const transport = new stdio_js_1.StdioServerTransport();
        await this._server.connect(transport);
    }
    async stop() {
        await this._server.close();
        await this._page?.context()?.browser()?.close();
    }
}
exports.Server = Server;
