#!/usr/bin/env node
// 测试小红书发布API
const http = require('http');

const data = JSON.stringify({
  title: '测试标题',
  content: '测试内容',
  imageUrl: 'http://localhost:3001/uploads/test.jpg',
  tags: ['#测试', '#自动化']
});

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/xiaohongshu/publish',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    // 需要添加认证token
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' // 这里需要真实的token
  }
};

console.log('📤 测试发布API...');
console.log('请求数据:', JSON.parse(data));

const req = http.request(options, (res) => {
  console.log(`\n状态码: ${res.statusCode}`);
  console.log('响应头:', res.headers);

  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });

  res.on('end', () => {
    console.log('\n响应内容:');
    try {
      console.log(JSON.parse(body));
    } catch (e) {
      console.log(body);
    }
  });
});

req.on('error', (error) => {
  console.error('\n❌ 请求失败:', error.message);
  console.error('错误详情:', error);
});

req.write(data);
req.end();
