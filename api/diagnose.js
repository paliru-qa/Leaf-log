export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GROQ_API_KEY is not set in the Vercel environment variables. Add it in Project Settings → Environment Variables.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  const { name, latin, room, question } = body || {};
  // Answer language = UI language. Anything other than 'uk' is treated as English (the default).
  const lang = body && body.lang === 'uk' ? 'uk' : 'en';
  if (!name || !question) {
    return res.status(400).json({ error: lang === 'en' ? 'Plant name or question is missing' : 'Не вказано назву рослини або питання' });
  }
  const answerLanguage = lang === 'en' ? 'English' : 'Ukrainian';

  const systemPrompt =
    'You are an experienced plant pathologist who advises on the care of indoor and balcony plants. ' +
    'Answer in ' + answerLanguage + ', concisely and to the point, without introductions, greetings or unnecessary explanations. ' +
    'NEVER make up facts — if a symptom is ambiguous, honestly list the 2-3 most likely causes instead of presenting one as certain.';

  const userPrompt =
    `Plant: "${name}"` +
    (latin ? ` (${latin})` : '') +
    (room ? `, location: ${room}` : '') +
    `.\n\nThe owner describes the problem: "${question}"\n\n` +
    'Give a short answer in two steps:\n' +
    '1) What it most likely is — the 1-2 most likely causes (briefly, without lengthy explanations).\n' +
    '2) What exactly to do — 2-3 clear actions.\n' +
    'At most 5-6 short sentences in total. No bulleted lists with asterisks, just short sentences or numbered sentences. No opening phrases like "Thanks for the question".\n\n' +
    'IMPORTANT: write the whole answer in ' + answerLanguage + ' (the question above may be in any language).';

  function sleep(ms){ return new Promise(function(resolve){ setTimeout(resolve, ms); }); }

  async function callGroq(model){
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.4,
        max_completion_tokens: 700,
        reasoning_effort: 'low'
      })
    });
    const data = await r.json();
    return { ok: r.ok, status: r.status, data: data };
  }

  function isOverloaded(result){
    var msg = (result.data && result.data.error && result.data.error.message) || '';
    return result.status === 503 || result.status === 429 || /overload|high demand|unavailable|rate limit/i.test(msg);
  }

  // llama-3.3-70b-versatile / llama-3.1-8b-instant were deprecated by Groq — replaced with current
  // production models (openai/gpt-oss-*). If GROQ_MODEL is set in Vercel, only that model is used.
  const modelsToTry = process.env.GROQ_MODEL
    ? [process.env.GROQ_MODEL]
    : ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

  function extractText(result){
    try {
      return (result.data.choices[0].message.content || '').trim();
    } catch (e) {
      return '';
    }
  }

  try {
    var lastResult = null;
    var text = '';
    for (var m = 0; m < modelsToTry.length; m++) {
      var model = modelsToTry[m];
      for (var attempt = 0; attempt < 2; attempt++) {
        lastResult = await callGroq(model);
        if (lastResult.ok) {
          text = extractText(lastResult);
          if (text) break;
        } else if (!isOverloaded(lastResult)) {
          break;
        }
        await sleep(700);
      }
      if (text) break;
    }

    if (!lastResult.ok) {
      var errMsg = (lastResult.data && lastResult.data.error && lastResult.data.error.message) || (lang === 'en' ? 'Groq API error' : 'Помилка Groq API');
      if (isOverloaded(lastResult)) {
        errMsg = lang === 'en'
          ? 'Groq servers are overloaded right now. Please try again in a minute or two.'
          : 'Сервери Groq зараз перевантажені. Спробуй ще раз за хвилину-дві.';
      }
      return res.status(500).json({ error: errMsg });
    }

    if (!text) {
      return res.status(500).json({
        error: lang === 'en'
          ? 'Groq returned an empty response after several attempts. Please try again in a minute.'
          : 'Groq повернув порожню відповідь після кількох спроб. Спробуй ще раз за хвилину.'
      });
    }

    return res.status(200).json({ answer: text });
  } catch (err) {
    console.error('Groq diagnose call failed', err);
    return res.status(500).json({ error: String(err) });
  }
}
