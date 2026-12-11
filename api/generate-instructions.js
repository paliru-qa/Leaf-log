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
  const { name, latin, room } = body || {};
  // Result language = UI language. Anything other than 'uk' is treated as English (the default).
  const lang = body && body.lang === 'uk' ? 'uk' : 'en';
  if (!name) {
    return res.status(400).json({ error: lang === 'en' ? 'Plant name is missing' : 'Не вказано назву рослини' });
  }
  const outputLanguage = lang === 'en' ? 'English' : 'Ukrainian';

  // The prompt itself is in English; fertilizer names, sentence patterns and style examples are
  // output text, so they are given in the output language.
  // Available fertilizers: the ones actually in stock — update here if the range changes.
  // Ideal types: a fixed vocabulary, so the AI does not invent new variants every time.
  const FERT = {
    roses:         { uk: 'для троянд', en: 'for roses' },
    tomatoes:      { uk: 'для томатів і розсади', en: 'for tomatoes and seedlings' },
    mediterranean: { uk: 'для середземноморських', en: 'for Mediterranean plants' },
    palms:         { uk: 'для пальм і зелених рослин', en: 'for palms and green foliage plants' },
    hydrangeas:    { uk: 'для гортензій', en: 'for hydrangeas' },
    cacti:         { uk: 'для кактусів і сукулентів', en: 'for cacti and succulents' },
    orchids:       { uk: 'для орхідей', en: 'for orchids' },
    flowering:     { uk: 'для квітучих кімнатних рослин', en: 'for flowering houseplants' },
    citrus:        { uk: 'для цитрусових/середземноморських', en: 'for citrus/Mediterranean plants' },
    vegetables:    { uk: 'для овочів', en: 'for vegetables' },
    foliage:       { uk: 'для зелені', en: 'for foliage plants' },
    acidLoving:    { uk: 'для рослин з кислим ґрунтом', en: 'for acid-loving plants' },
  };
  const NO_FERT = { uk: 'не удобрювати', en: 'do not fertilize' }[lang];
  const NO_FERT_OR_WEAK = {
    uk: 'не удобрювати або дуже слабко ' + FERT.palms.uk,
    en: 'do not fertilize, or very diluted ' + FERT.palms.en,
  }[lang];
  // Fertilizer sentence: exact match / substitution.
  const fertMatch = {
    uk: function(option){ return 'Підходить ' + option + '.'; },
    en: function(option){ return 'Suitable: ' + option + '.'; },
  }[lang];
  const fertSubstitute = {
    uk: function(ideal, option){ return 'Ідеально — ' + ideal + ', з наявного — ' + option + '.'; },
    en: function(ideal, option){ return 'Ideal: ' + ideal + '; closest available: ' + option + '.'; },
  }[lang];
  const STYLE_EXAMPLES = {
    uk: [
      'Дуже багато сонця, тісний горщик, полив після сильного просихання, не оприскувати, прищипувати витягнуті пагони.',
      'Поливати тільки після підсихання верхніх 3-4 см, не тримати в холоді, без протягів.',
      'Не пересушувати повністю, але й не тримати мокрим постійно; більше світла для яскравого забарвлення листя.',
      'Полив після підсихання 2-3 см, багато світла, прищипувати для кущіння.',
    ],
    en: [
      'Lots of direct sun, snug pot, water after drying out well, do not mist, pinch leggy shoots.',
      'Water only after the top 3-4 cm dry out, keep away from cold, no drafts.',
      'Do not let it dry out completely, but do not keep it constantly wet; more light for brighter leaf color.',
      'Water after the top 2-3 cm dry, lots of light, pinch to encourage bushiness.',
    ],
  }[lang];
  function f(key){ return '"' + FERT[key][lang] + '"'; }

  const AVAILABLE_FERTILIZERS_LIST =
    f('roses') + ' (true roses, Rosa), ' +
    f('tomatoes') + ' (edible vegetables: tomatoes, peppers, basil, lettuce, seedlings), ' +
    f('mediterranean') + ' (citrus, rosemary, pomegranate, fig, olive), ' +
    f('palms') + ' (most ordinary decorative indoor/balcony plants with green leaves), ' +
    f('hydrangeas') + ' (Hydrangea only)';

  // Strict table of which available fertilizer replaces each ideal type.
  const FERTILIZER_MAPPING =
    'Available fertilizers (use these names exactly as written): ' + AVAILABLE_FERTILIZERS_LIST + '.\n\n' +
    '- Cacti, succulents → ideal type ' + f('cacti') + ' → available: "' + NO_FERT + '", or very diluted ' + f('palms') + '.\n' +
    '- Orchids → ideal type ' + f('orchids') + ' → available: ' + f('palms') + ' (weaker concentration).\n' +
    '- Flowering houseplants and tropical flowering vines/shrubs grown for their flowers, NOT for edible fruit (e.g. stephanotis, hoya, bougainvillea, impatiens, petunia, azalea) → ideal type ' + f('flowering') + ' → available: ' + f('palms') + '.\n' +
    '- Citrus, rosemary, pomegranate, fig, olive (edible Mediterranean plants) → ideal type ' + f('citrus') + ' → available: ' + f('mediterranean') + ' (exact match).\n' +
    '- ONLY true shrub/garden/indoor roses of the genus Rosa → ideal type ' + f('roses') + ' → available: ' + f('roses') + ' (exact match).\n' +
    '- Hydrangeas (Hydrangea) → ideal type ' + f('hydrangeas') + ' → available: ' + f('hydrangeas') + ' (exact match).\n' +
    '- Edible vegetables, herbs, seedlings (tomatoes, peppers, basil, lettuce) → ideal type ' + f('vegetables') + ' → available: ' + f('tomatoes') + ' (exact match).\n' +
    '- Ordinary decorative indoor/balcony plants with green leaves that do NOT flower as decoration (scindapsus, epipremnum, aglaonema, dracaena, zamioculcas, monstera, ficus, palms, tradescantia, coffee, avocado) → ideal type ' + f('foliage') + ' → available: ' + f('palms') + ' (exact match).\n' +
    '- Conifers, azaleas/rhododendrons outside the hydrangea entry → ideal type ' + f('acidLoving') + ' → available: ' + f('palms') + '.\n\n' +
    'CRITICAL: choose ' + f('roses') + ' ONLY for true roses (genus Rosa), and ' + f('mediterranean') + ' ONLY for citrus/rosemary/pomegranate/fig/olive. ' +
    'NEVER choose these two categories "by default" or "at random" for plants that are not roses or Mediterranean plants — this is a common mistake. ' +
    'For any flowering decorative plant that is NOT a rose and NOT a hydrangea (vines, tropical flowering shrubs, etc.) the ideal type is always ' + f('flowering') + ', and the available option is almost always ' + f('palms') + '.\n\n' +
    'READY-MADE EXAMPLES (follow exactly this pattern for similar plants):\n' +
    '- Stephanotis (tropical flowering vine) → "' + fertSubstitute(FERT.flowering[lang], FERT.palms[lang]) + '"\n' +
    '- Garden rose (Rosa) → "' + fertMatch(FERT.roses[lang]) + '"\n' +
    '- Meyer lemon (citrus) → "' + fertMatch(FERT.mediterranean[lang]) + '"\n' +
    '- Scindapsus (ordinary green vine without flowers) → "' + fertMatch(FERT.palms[lang]) + '"\n' +
    '- Haworthia (succulent) → "' + fertSubstitute(FERT.cacti[lang], NO_FERT_OR_WEAK) + '"\n' +
    '- Potted tomato (vegetable) → "' + fertMatch(FERT.tomatoes[lang]) + '"\n\n' +
    'If the ideal type and the available option are THE SAME wording, write it only once ("' + fertMatch('X') + '"), ' +
    'NEVER repeat the same name twice as "' + fertSubstitute('X', 'X') + '".';

  const systemPrompt =
    'You write short but INFORMATIVE plant-care notes for yourself. ' +
    'Output language: ' + outputLanguage + ' — the value of the "instructions" field must be written in natural ' + outputLanguage + ', without mixing languages.\n' +
    'Do NOT explain why or what for. Do NOT write full sentences with a subject and a predicate such as "the plant likes...", "watering should be...". ' +
    'THE MOST IMPORTANT RULE IS ACCURACY: NEVER make up facts. If you are not 100% sure about a specific trait of the species ' +
    '(especially misting — it is often confused), simply do NOT mention it and pick another detail you are sure about. ' +
    'A less specific but true tip is better than made-up specifics. It is fine to give only ONE specific detail if that is all you are sure about — do not add a second one artificially just to fill space.\n' +
    'Avoid empty generic phrases like "moderate light", "lots of sun", "do not overwater" ON THEIR OWN without any specifics — ' +
    'where you can, add a species-specific trait: snug/roomy pot, sensitivity to cold/drafts/standing water, need for high air humidity, ' +
    'misting (only if you know for sure whether it is OK), typical pests of this species, whether pinching/shaping of shoots is needed ' +
    '(relevant for herbs, vegetables, bushy and trailing plants — basil, tomatoes, peppers, petunia, pomegranate, avocado), support for vines.\n' +
    'Write in commands/phrases separated by commas, like a telegram — but you have a bit more room: do not compress artificially if there are 2-3 truly important and reliable details.\n' +
    'Examples of the desired style for the "instructions" field (copy exactly this tone and level of detail):\n' +
    STYLE_EXAMPLES.map(function(e){ return '"' + e + '"\n'; }).join('') +
    'No introductions, greetings, explanations of reasons, lists or asterisks; do not repeat the plant name in the text.\n\n' +
    'FERTILIZER CHOICE — follow this mapping table STRICTLY so the result is the same every time for the same species:\n' +
    FERTILIZER_MAPPING + '\n\n' +
    'In the "instructions" field, put this in one short sentence: if the ideal type exactly matches the available one — just "' + fertMatch('<option from the list>') + '" ' +
    'If it is a substitution — "' + fertSubstitute('<ideal type>', '<option from the list>') + '"';

  const userPrompt =
    `Plant: "${name}"` +
    (latin ? ` (${latin})` : '') +
    (room ? `, location: ${room}` : '') +
    '.\n\n' +
    'Fill in the "instructions" field like this: one or two sentences (roughly up to 40 words) covering watering, light/sun and the species-specific traits you are truly sure about (misting, pot snugness, humidity, cold/drafts, pests, shaping) — not generic words, but the specifics of this particular species. Do not cut an important detail for brevity — a slightly longer sentence is better than lost information.\n\n' +
    'Then, in the same field, add one more separate sentence about fertilizer using the two-step approach described above (ideal type + closest available option). ' +
    'Separate the sentences in "instructions" with a semicolon or a new line.\n\n' +
    'Fill in "water_days" and "fert_days" with realistic numbers for this species.\n\n' +
    'Return exactly one JSON object with three keys: instructions, water_days, fert_days. Nothing else.\n\n' +
    'IMPORTANT: write the "instructions" value in ' + outputLanguage + '.';

  function extractJson(text){
    var trimmed = text.trim();
    // Strip possible markdown fences ```json ... ```
    trimmed = trimmed.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    var start = trimmed.indexOf('{');
    var end = trimmed.lastIndexOf('}');
    if(start === -1 || end === -1 || end < start) return null;
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch (e) {
      return null;
    }
  }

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
        temperature: 0.15,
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

  // Models in priority order — if the first one is overloaded/unavailable, try the next.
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
          if (text) break; // got a non-empty answer — done
          // a reasoning model (gpt-oss) sometimes spends the whole token limit on
          // hidden "thinking" and never gets to the final text — this is not an
          // HTTP error, so retry / try another model instead of giving up right away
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
          ? 'Groq servers are overloaded right now. This is temporary — please try again in a minute or two.'
          : 'Сервери Groq зараз перевантажені. Це тимчасово — спробуй ще раз за хвилину-дві.';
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

    var parsed = extractJson(text);
    if (!parsed || !parsed.instructions) {
      // Fallback: if the model did not follow the JSON format, return at least the raw text
      return res.status(200).json({ instructions: text, waterDays: null, fertDays: null });
    }

    var waterDays = parseInt(parsed.water_days, 10);
    var fertDays = parseInt(parsed.fert_days, 10);

    return res.status(200).json({
      instructions: String(parsed.instructions).trim(),
      waterDays: isNaN(waterDays) ? null : Math.max(1, Math.min(60, waterDays)),
      fertDays: isNaN(fertDays) ? null : Math.max(1, Math.min(90, fertDays))
    });
  } catch (err) {
    console.error('Groq call failed', err);
    return res.status(500).json({ error: String(err) });
  }
}
