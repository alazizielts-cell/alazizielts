const OpenAI = require('openai');
const { normalizeBand, calculateWritingBand } = require('./bandScore');

const MODEL = process.env.OPENAI_WRITING_MODEL || 'gpt-4o-mini';

const WRITING_PROMPTS = {
  1: {
    task1: 'The maps below show an industrial area in the town of Norbiton, and planned future development of the site. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    task1_data: 'Two maps. NOW: Norbiton industrial area lies east of the town, south of a river with farmland on the north bank. A road from the main road in the south leads up to a roundabout in the centre. About 8 factories surround the roundabout and stretch east in two rows. FUTURE: all factories are gone. Housing replaces them (blocks west and east of the roundabout, and a row along the east). The road is extended north from the roundabout across a new bridge over the river to farmland, where more housing is built. Shops and a medical centre are added south-west/south of the roundabout, a playground north-east, and a school on the far east side. A second roundabout is added where the road meets the main road in the south.',
    task2: 'It is important for people to take risks, both in their professional lives and their personal lives. Do you think the advantages of taking risks outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
  },
  2: {
    task1: 'The table and charts below give information on the police budget for 2017 and 2018 in one area of Britain. The table shows where the money came from and the charts show how it was distributed. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    task1_data: 'Table – Police Budget 2017 vs 2018 (in £m). Sources: National Government 175.5m vs 177.8m; Local Taxes 91.2m vs 102.3m; Other sources (eg grants) 38m vs 38.5m; Total 304.7m vs 318.6m. Pie charts – how the money was spent: 2017: Salaries (officers and staff) 75%, Technology 8%, Buildings and transport 17%. 2018: Salaries 69%, Technology 14%, Buildings and transport 17%.',
    task2: 'Some children spend hours every day on their smartphones. Why is this the case? Do you think this is a positive or a negative development? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
  },
  3: {
    task1: 'The chart below gives information about how families in one country spent their weekly income in 1968 and in 2018. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    task1_data: 'Bar chart – average weekly spending by families, % of weekly income, 1968 vs 2018 (approximate). Food 35 vs 17; Housing 10 vs 19; Fuel and power 6 vs 4; Clothing and footwear 10 vs 5; Household goods 8 vs 8; Personal goods 8 vs 4; Transport 8 vs 14; Leisure 9 vs 22.',
    task2: 'Some people believe that professionals, such as doctors and engineers, should be required to work in the country where they did their training. Others believe they should be free to work in another country if they wish. Discuss both these views and give your own opinion. Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
  },
  4: {
    task1: 'The graph below shows the number of shops that closed and the number of new shops that opened in one country between 2011 and 2018. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    task1_data: 'Line graph – number of shop closures and openings 2011–2018 (approximate). Closures: 2011 6,400; 2012 5,900; 2013 7,200; 2014 6,500; 2015 600; 2016 5,200; 2017 5,000; 2018 5,200. Openings: 2011 8,500; 2012 3,900; 2013 5,000; 2014 6,200; 2015 4,000; 2016 4,000; 2017 4,200; 2018 3,000.',
    task2: 'Nowadays, a growing number of people with health problems are trying alternative medicines and treatments instead of visiting their usual doctor. Do you think this is a positive or a negative development? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
  },
  5: {
    task1: 'The charts below show the sales of new cars in Australia in 1994, 2004 and 2013. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    task2: 'Governments should spend money on railways rather than roads. To what extent do you agree or disagree with this statement?',
    // Chart data for the grader, which cannot see the image.
    task1_data: 'Pie charts of new car sales in Australia (April). 1994: total 42,900 – Sedans 74%, SUVs 7%, Others 19%. 2004: total 71,000 – Sedans 62%, SUVs 17%, Others 21%. 2013: total 85,000 – Sedans 51%, SUVs 17%, Others 32%.',
  },
  6: {
    task1: 'The chart below shows the depth of snow (cm) in a particular ski resort in Canada in three years. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    task2: 'Some people claim that not enough of the waste from homes is recycled. They say that the only way to increase recycling is for governments to make it a legal requirement. To what extent do you think laws are needed to make people recycle more of their waste?',
    task1_data: 'Bar chart "Average snow depth by month" (cm), approximate values read from the chart. Nov: year one 95, year two 80, year three 105. Dec: 135, 65, 145. Jan: 150, 115, 165. Feb: 450, 390, 340. Mar: 460, 390, 340. Apr: 395, 460, 290.',
  },
};

function hasWritingPrompts(testNumber) {
  return Boolean(WRITING_PROMPTS[Number(testNumber)]);
}

function getWritingPrompts(testNumber) {
  const prompts = WRITING_PROMPTS[Number(testNumber)];
  if (!prompts) {
    const err = new Error(`Writing prompts for Mock ${testNumber} have not been added yet.`);
    err.code = 'NO_WRITING_PROMPTS';
    throw err;
  }
  return prompts;
}

function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function buildGradingPrompt(task1Text, task2Text, testNumber) {
  const prompts = getWritingPrompts(testNumber);
  return `You are an experienced IELTS Academic Writing examiner. Assess each response strictly against the IELTS public band descriptors: Task Achievement/Response, Coherence and Cohesion, Lexical Resource, and Grammatical Range and Accuracy.
Rules: For Task 1, check the candidate's figures and trends against the visual data below; wrong or invented data, no overview, or missing key features lower Task Achievement. Task 1 needs at least 150 words and Task 2 at least 250: penalise shorter answers. An off-topic or memorised answer that does not address the prompt scores low for Task Achievement/Response. An empty or near-empty answer gets band 0-1.
Word counts: Task 1 = ${countWords(task1Text)} words, Task 2 = ${countWords(task2Text)} words.

TASK 1 PROMPT:
${prompts.task1}${prompts.task1_data ? `\n\nTASK 1 VISUAL DATA (what the candidate saw):\n${prompts.task1_data}` : ''}

TASK 1 STUDENT RESPONSE:
${task1Text || '(No response submitted.)'}

TASK 2 PROMPT:
${prompts.task2}

TASK 2 STUDENT RESPONSE:
${task2Text || '(No response submitted.)'}

First decide for each task whether the response actually answers THIS prompt (not a different topic, not a memorised generic essay). If it does not, Task Achievement/Response must be band 4 or lower and the task band must reflect that.

Return ONLY valid JSON in exactly this shape:
{
  "task1_on_topic": <true or false>,
  "task1_topic_note": "<one sentence: does it describe the given visual and its key features?>",
  "task1_criteria": { "TA": <0-9, 0.5 steps>, "CC": <0-9>, "LR": <0-9>, "GRA": <0-9> },
  "task1_band": <number from 0 to 9 in 0.5 steps>,
  "task1_feedback": "<specific feedback, 2-4 sentences>",
  "task2_on_topic": <true or false>,
  "task2_topic_note": "<one sentence: does it answer the exact question asked?>",
  "task2_criteria": { "TR": <0-9, 0.5 steps>, "CC": <0-9>, "LR": <0-9>, "GRA": <0-9> },
  "task2_band": <number from 0 to 9 in 0.5 steps>,
  "task2_feedback": "<specific feedback, 2-4 sentences>",
  "key_errors": [ { "original": "<short quote from the student>", "correction": "<corrected version>" } ],
  "strengths": "<overall strengths>",
  "improvements": "<highest-priority improvements>"
}
key_errors: up to 5 of the most important language mistakes, quoted exactly. Each task band should be close to the average of its four criteria.
Do not calculate the overall Writing band; the server calculates the official Task 1/Task 2 weighting.`;
}

function cleanCriteria(raw, keys) {
  const result = {};
  for (const key of keys) {
    const value = normalizeBand(raw?.[key]);
    if (value != null) result[key] = value;
  }
  return result;
}

async function gradeWriting(task1Text, task2Text, testNumber) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const err = new Error('OPENAI_API_KEY is not configured on the server.');
    err.code = 'NO_API_KEY';
    throw err;
  }

  const client = new OpenAI({ apiKey });
  const completion = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 2000,
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: buildGradingPrompt(task1Text, task2Text, testNumber) }],
  });

  const textContent = completion.choices?.[0]?.message?.content;
  if (!textContent) throw new Error('No text response received from the grading model.');

  let parsed;
  try {
    parsed = JSON.parse(textContent.trim().replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, ''));
  } catch {
    throw new Error('Could not parse the grading model response as JSON.');
  }

  const task1Band = normalizeBand(parsed.task1_band);
  const task2Band = normalizeBand(parsed.task2_band);
  if (task1Band == null || task2Band == null) throw new Error('The grading model returned invalid band scores.');

  return {
    task1_band: task1Band,
    task2_band: task2Band,
    writing_band: calculateWritingBand(task1Band, task2Band),
    feedback: JSON.stringify({
      task1_feedback: String(parsed.task1_feedback || ''),
      task2_feedback: String(parsed.task2_feedback || ''),
      task1_on_topic: parsed.task1_on_topic !== false,
      task2_on_topic: parsed.task2_on_topic !== false,
      task1_topic_note: String(parsed.task1_topic_note || ''),
      task2_topic_note: String(parsed.task2_topic_note || ''),
      task1_criteria: cleanCriteria(parsed.task1_criteria, ['TA', 'CC', 'LR', 'GRA']),
      task2_criteria: cleanCriteria(parsed.task2_criteria, ['TR', 'CC', 'LR', 'GRA']),
      key_errors: (Array.isArray(parsed.key_errors) ? parsed.key_errors : [])
        .slice(0, 5)
        .map((item) => ({ original: String(item?.original || ''), correction: String(item?.correction || '') }))
        .filter((item) => item.original || item.correction),
      strengths: String(parsed.strengths || ''),
      improvements: String(parsed.improvements || ''),
      model: MODEL,
    }),
  };
}

module.exports = { gradeWriting, getWritingPrompts, hasWritingPrompts, WRITING_PROMPTS };
