
import http from 'node:http';
import 'dotenv/config';

const PORT = 3001;
// AI 可调用的工具定义
const tools = [
  {
    type: 'function',
    function: {
      name: 'generate_video_script',
      description: '根据用户提供的视频主题、时长和镜头数量，生成视频脚本',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            description: '视频主题',
          },
          duration: {
            type: 'number',
            description: '视频总时长，单位秒',
          },
          shot_count: {
            type: 'number',
            description: '视频镜头数量',
          },
        },
        required: ['topic', 'duration', 'shot_count'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_storyboard',
      description: '根据视频主题和镜头数量，生成视频分镜',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            description: '视频主题',
          },
          shot_count: {
            type: 'number',
            description: '视频镜头数量',
          },
        },
        required: ['topic', 'shot_count'],
      },
    },
  },
];
// 工具执行函数
const toolHandlers = {
  generate_video_script: async (args) => {
    const { topic, duration, shot_count } = args;

    // 参数校验
    if (typeof topic !== 'string' || !topic.trim()) {
      throw new Error('视频主题不能为空');
    }

    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 600
    ) {
      throw new Error('视频时长必须是 1～600 秒');
    }

    if (
      !Number.isInteger(shot_count) ||
      shot_count < 1 ||
      shot_count > 20
    ) {
      throw new Error('镜头数量必须是 1～20');
    }

    // 返回工具执行结果
    return {
      success: true,
      data: {
        topic,
        duration,
        shot_count,
        message: '视频脚本生成参数已校验，等待 AI 生成具体脚本',
      },
    };
  },
  generate_storyboard: ({ topic, shot_count }) => {
    if (typeof topic !== 'string' || !topic.trim()) {
      throw new Error('视频主题不能为空');
    }

    if (!Number.isInteger(shot_count) || shot_count < 1 || shot_count > 20) {
      throw new Error('镜头数量必须是 1～20 之间的整数');
    }

    return {
      success: true,
      data: {
        topic,
        shot_count,
        message: '视频分镜参数已校验，等待 AI 生成具体分镜',
      },
    };
  },
};
// 执行 AI 返回的工具调用
async function executeToolCalls(toolCalls) {
  const toolMessages = [];

  for (const toolCall of toolCalls.values()) {
    try {
      const functionName = toolCall.function.name;
      const handler = toolHandlers[functionName];

      // 检查工具是否在白名单中
      if (!handler) {
        throw new Error(`不支持的工具：${functionName}`);
      }

      // 解析 AI 返回的 JSON 参数
      const args = JSON.parse(toolCall.function.arguments || '{}');

      // 执行对应工具
      const result = await handler(args);

      toolMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    } catch (error) {
      // 工具执行失败，也要把错误结果交回 AI
      toolMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify({
          success: false,
          error: error.message,
        }),
      });
    }
  }

  return toolMessages;
}
const API_KEY = process.env.OPENAI_API_KEY;
const BASE_URL = process.env.OPENAI_BASE_URL;
const MODEL = process.env.OPENAI_MODEL;

if (!API_KEY || !BASE_URL || !MODEL) {
  throw new Error('缺少必要的 AI 环境变量');
}

async function readRequestBody(req) {
  let body = '';

  for await (const chunk of req) {
    body += chunk;
  }

  return JSON.parse(body || '{}');
}

const server = http.createServer(async (req, res) => {
  if (req.url !== '/api/chat' || req.method !== 'POST') {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const abortController = new AbortController();

  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  try {
    const { messages } = await readRequestBody(req);

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      !messages.every((item) =>
        ['user', 'assistant'].includes(item.role) &&
        typeof item.content === 'string'
      ) ||
      messages[messages.length - 1].role !== 'user'
    ) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '对话消息格式不正确' }));
      return;
    }

    // 只保留最近 20 条历史消息
    const recentMessages = messages.slice(-20);

    // 保存本轮模型调用所需的完整对话上下文
    const conversationMessages = [
      {
        role: 'system',
        content: '你是一个专业的 AI 视频创作助手，擅长脚本生成和视频分镜设计。',
      },
      ...recentMessages,
    ];
    // 调用 DeepSeek API
    const response = await fetch(
      `${BASE_URL.replace(/\/$/, '')}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: conversationMessages,
          tools,
          tool_choice: 'auto', // 自动选择工具或使用 AI 生成内容
          thinking: {
            type: 'disabled',
          },
          stream: true,
        }),
        signal: abortController.signal,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`DeepSeek API 错误（${response.status}）：${errorText}`);
    }

    if (!response.body) {
      throw new Error('DeepSeek 没有返回流式数据');
    }

    // 将 DeepSeek 的 SSE 转发给前端
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    // 累积流式返回的工具调用信息
    const toolCalls = new Map();

    try {
      streamLoop: while (true) {
        const { done, value } = await reader.read();

        if (done) {
          buffer += decoder.decode();
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() ?? '';

        for (const event of events) {
          const dataLine = event
            .split(/\r?\n/)
            .find((line) => line.startsWith('data:'));

          if (!dataLine) continue;

          const data = dataLine.slice(5).trim();

          if (data === '[DONE]') {
            break streamLoop;
          }

        const parsed = JSON.parse(data);
        const delta = parsed.choices?.[0]?.delta;

        // 获取普通文本内容
        const content = delta?.content;

        // 累积工具调用信息
        for (const item of delta?.tool_calls ?? []) {
          const index = item.index;

          if (!toolCalls.has(index)) {
            toolCalls.set(index, {
              id: '',
              type: 'function',
              function: {
                name: '',
                arguments: '',
              },
            });
          }

          const current = toolCalls.get(index);

          if (item.id) {
            current.id = item.id;
          }

          if (item.type) {
            current.type = item.type;
          }

          if (item.function?.name) {
            current.function.name += item.function.name;
          }

          if (item.function?.arguments) {
            current.function.arguments += item.function.arguments;
          }
        }

          if (typeof content === 'string' && content) {
            res.write(
              `data: ${JSON.stringify({ content })}\n\n`
            );
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    // 如果 AI 返回了工具调用
    if (toolCalls.size > 0) {
      // 将 AI 的工具调用记录加入对话历史
      conversationMessages.push({
        role: 'assistant',
        tool_calls: Array.from(toolCalls.values()),
      });

      // 执行工具，并取得工具执行结果
      const toolMessages = await executeToolCalls(toolCalls);

      // 将工具结果加入对话历史
      conversationMessages.push(...toolMessages);
    }
    // 第二次请求：让 AI 根据工具执行结果生成最终回答
    if (toolCalls.size > 0) {
      const secondResponse = await fetch(
        `${BASE_URL.replace(/\/$/, '')}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${API_KEY}`,
          },
          body: JSON.stringify({
            model: MODEL,
            messages: conversationMessages,
            thinking: {
              type: 'disabled',
            },
            stream: true,
          }),
          signal: abortController.signal,
        }
      );

      if (!secondResponse.ok) {
        const errorText = await secondResponse.text();
        throw new Error(
          `DeepSeek 第二次请求失败（${secondResponse.status}）：${errorText}`
        );
      }
      // 读取第二次请求的流式响应
      if (!secondResponse.body) {
        throw new Error('DeepSeek 第二次请求没有返回流式数据');
      }

      const secondReader = secondResponse.body.getReader();
      const secondDecoder = new TextDecoder();
      let secondBuffer = '';

      try {
        secondStreamLoop: while (true) {
          const { done, value } = await secondReader.read();

          if (done) {
            secondBuffer += secondDecoder.decode();
            break;
          }

          secondBuffer += secondDecoder.decode(value, {
            stream: true,
          });

          const events = secondBuffer.split(/\r?\n\r?\n/);
          secondBuffer = events.pop() ?? '';

          for (const event of events) {
            const dataLine = event
              .split(/\r?\n/)
              .find((line) => line.startsWith('data:'));

            if (!dataLine) continue;

            const data = dataLine.slice(5).trim();

            if (data === '[DONE]') {
              break secondStreamLoop;
            }

            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;

            if (typeof content === 'string' && content) {
              res.write(
                `data: ${JSON.stringify({ content })}\n\n`
              );
            }
          }
        }
      } finally {
        secondReader.releaseLock();
      }
    }
    if (!res.writableEnded && !res.destroyed) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      return;
    }

    console.error('AI 请求失败：', error.message);

    if (!res.headersSent) {
      res.writeHead(502, {
        'Content-Type': 'application/json; charset=utf-8',
      });
      res.end(JSON.stringify({
        error: 'AI 服务调用失败，请检查 API 配置',
      }));
    } else if (!res.destroyed) {
      res.write(
        `data: ${JSON.stringify({ content: '\n\n[错误] AI 服务调用失败' })}\n\n`
      );
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log(`DeepSeek AI 服务运行于 http://localhost:${PORT}`);
});
