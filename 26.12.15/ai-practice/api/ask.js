const model = 'gemini-4-hydrogen';
const maxQuestionLength = 1000;

function reply(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  });
}

export async function answerQuestion(request, apiKey = process.env.GEMINI_API_KEY) {
  if (request.method !== 'POST') {
    return reply({ error: '질문은 POST로 보내 주세요.' }, 405, { Allow: 'POST' });
  }

  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    return reply({ error: '질문을 JSON 형식으로 보내 주세요.' }, 415);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return reply({ error: '질문을 읽을 수 없어요. 다시 입력해 주세요.' }, 400);
  }

  const question = typeof input?.question === 'string' ? input.question.trim() : '';
  if (!question || question.length > maxQuestionLength) {
    return reply({ error: '질문을 1~1,000자로 입력해 주세요.' }, 400);
  }

  const key = apiKey?.trim();
  if (!key) {
    return reply({ error: '서버에 Gemini API 키가 없어요. .env.local에 키를 넣고 다시 질문해 주세요.' }, 503);
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: '사용자의 질문에 한국어로 쉽고 간결하게 답하세요. 확실하지 않은 사실은 지어내지 말고 모른다고 하세요.' }],
          },
          contents: [{ role: 'user', parts: [{ text: question }] }],
          generationConfig: {
            maxOutputTokens: 768,
            thinkingConfig: { thinkingLevel: 'LOW' },
          },
        }),
      },
    );

    if (response.status === 429) {
      return reply({ error: 'Gemini 사용 한도에 도달했어요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    }
    if ([400, 401, 403].includes(response.status)) {
      return reply({ error: 'Gemini가 요청을 받지 못했어요. AI Studio에서 키와 프로젝트 권한을 확인해 주세요.' }, 502);
    }
    if (response.status === 404) {
      return reply({ error: 'Gemini 모델을 찾을 수 없어요. AI Studio에서 사용 가능한 모델을 확인해 주세요.' }, 502);
    }
    if (!response.ok) {
      return reply({ error: '지금 Gemini에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
    }

    const result = await response.json();
    const answer = result.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought && typeof part.text === 'string')
      .map((part) => part.text)
      .join('')
      .trim();

    if (!answer) {
      return reply({ error: 'Gemini가 답을 보내지 않았어요. 질문을 바꿔 다시 물어보세요.' }, 422);
    }
    return reply({ answer });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return reply({ error: '답변을 기다리는 시간이 길어졌어요. 다시 시도해 주세요.' }, 504);
    }
    return reply({ error: '지금 Gemini에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
  }
}

export default {
  fetch(request) {
    return answerQuestion(request);
  },
};
