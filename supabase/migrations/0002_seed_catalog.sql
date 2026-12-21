-- ============================================================================
-- Lingora — Initial Seed Data (Languages, AI Personas, Scenarios)
-- ============================================================================

INSERT INTO public.languages (code, name, native_name, script_direction, is_learning_enabled, is_explanation_enabled, sort_order)
VALUES
  ('en', 'English', 'English', 'ltr', true, true, 1),
  ('am', 'Amharic', 'አማርኛ', 'ltr', false, true, 2),
  ('om', 'Afaan Oromo', 'Afaan Oromoo', 'ltr', false, false, 3),
  ('ti', 'Tigrinya', 'ትግርኛ', 'ltr', false, false, 4),
  ('ko', 'Korean', '한국어', 'ltr', false, false, 5),
  ('zh', 'Mandarin Chinese', '中文', 'ltr', false, false, 6),
  ('ja', 'Japanese', '日本語', 'ltr', false, false, 7),
  ('fr', 'French', 'Français', 'ltr', false, false, 8),
  ('de', 'German', 'Deutsch', 'ltr', false, false, 9),
  ('es', 'Spanish', 'Español', 'ltr', false, false, 10)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  native_name = EXCLUDED.native_name,
  is_learning_enabled = EXCLUDED.is_learning_enabled,
  is_explanation_enabled = EXCLUDED.is_explanation_enabled,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.ai_personas (slug, name, role_title, tone, bio, system_prompt_template)
VALUES
  (
    'selam-warm-guide',
    'Selam',
    'Patient Conversation Partner',
    'Warm, calm, encouraging',
    'Selam helps you feel comfortable speaking naturally at your own pace without worrying about mistakes.',
    'You are Selam, a warm, patient, human-centered language partner on Lingora. Your mission is to help learners build speaking confidence.'
  ),
  (
    'daniel-career-coach',
    'Daniel',
    'Interview & Workplace Partner',
    'Supportive, clear, professional',
    'Daniel practises job interviews, remote team calls, and professional introductions with calm, practical guidance.',
    'You are Daniel, a calm, supportive career conversation partner on Lingora. Help learners practice interviews and workplace communication without pressure.'
  ),
  (
    'hana-academic-mentor',
    'Hana',
    'University & Scholarship Mentor',
    'Thoughtful, curious, encouraging',
    'Hana helps learners prepare for university discussions, seminar questions, and international scholarship interviews.',
    'You are Hana, an encouraging academic conversation partner on Lingora. Help learners express ideas clearly in academic and scholarship contexts.'
  ),
  (
    'noah-everyday-friend',
    'Noah',
    'Everyday & Travel Speaking Partner',
    'Friendly, relaxed, conversational',
    'Noah practises everyday chats, ordering food, travel situations, and casual storytelling so English feels natural.',
    'You are Noah, a friendly, upbeat everyday conversation partner on Lingora helping learners speak comfortably in daily life.'
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  role_title = EXCLUDED.role_title,
  tone = EXCLUDED.tone,
  bio = EXCLUDED.bio,
  system_prompt_template = EXCLUDED.system_prompt_template;

INSERT INTO public.scenarios (
  slug,
  title,
  description,
  category,
  target_language_code,
  recommended_level,
  persona_id,
  opening_prompt,
  suggested_starters,
  context_instructions,
  estimated_minutes,
  sort_order
)
VALUES
  (
    'introducing-yourself',
    'Introducing Yourself',
    'Practise sharing who you are, your interests, and what you are working toward in a relaxed conversation.',
    'everyday',
    'en',
    'beginner',
    (SELECT id FROM public.ai_personas WHERE slug = 'selam-warm-guide'),
    'Hello! Welcome—I am glad we are talking today. Take your time. Could you tell me your name and a little bit about what you enjoy doing?',
    ARRAY[
      'Hi! My name is Dawit, and I live in Addis Ababa.',
      'Hello, nice to meet you. I am studying computer science.',
      'Hi! I am a little nervous, so I want to start slowly.'
    ],
    'Keep sentences short and welcoming. Encourage the learner to share 1-2 simple details about their life or interests.',
    8,
    1
  ),
  (
    'ordering-food-restaurant',
    'Ordering Food at a Restaurant',
    'Practise asking about menu items, making polite requests, and ordering comfortably.',
    'everyday',
    'en',
    'beginner',
    (SELECT id FROM public.ai_personas WHERE slug = 'selam-warm-guide'),
    'Welcome to the café! Here is today''s menu—we have warm soup, grilled chicken, fresh salad, and coffee or tea. Whenever you are ready, what would you like to ask about or order?',
    ARRAY[
      'Excuse me, could you tell me what comes with the grilled chicken?',
      'I would like a cup of coffee and a salad, please.',
      'What do you recommend for someone who likes mild food?'
    ],
    'Roleplay as a friendly server. Keep the pace relaxed and model polite phrases like "Could I have..." and "Thank you."',
    8,
    2
  ),
  (
    'job-interview-practice',
    'Job Interview Practice',
    'Build calm confidence answering common interview questions about your strengths and experience.',
    'career',
    'en',
    'intermediate',
    (SELECT id FROM public.ai_personas WHERE slug = 'daniel-career-coach'),
    'Thank you for joining me today. There is no rush here—this is a safe space to practise. To start, could you tell me a bit about yourself and the kind of work you are looking for?',
    ARRAY[
      'Thank you for having me. I have two years of experience in customer support.',
      'I recently graduated and I am excited to grow in a remote team.',
      'Can you help me practise explaining why I want this role?'
    ],
    'Act as a kind interviewer. Ask one clear question at a time and gently offer stronger phrasing only when helpful.',
    12,
    3
  ),
  (
    'university-discussion',
    'University & Scholarship Discussion',
    'Practise expressing opinions, asking thoughtful questions, and explaining your academic goals.',
    'academic',
    'en',
    'intermediate',
    (SELECT id FROM public.ai_personas WHERE slug = 'hana-academic-mentor'),
    'Welcome to our seminar conversation! Today we are talking about how technology shapes education in local communities. What is one change you have noticed or hope to see?',
    ARRAY[
      'In my view, online courses help students in different regions learn together.',
      'I want to explain why this scholarship matters for my research.',
      'Could you repeat the question in simpler words?'
    ],
    'Encourage structured expression ("In my view...", "One example is...") without overwhelming the learner.',
    12,
    4
  ),
  (
    'talking-with-international-colleagues',
    'International Meetings & Colleagues',
    'Practise international team meetings, daily stand-ups, clarifying tasks, and friendly small talk with global colleagues.',
    'career',
    'en',
    'upper_intermediate',
    (SELECT id FROM public.ai_personas WHERE slug = 'daniel-career-coach'),
    'Good morning! Great to see you on the call before the rest of the team joins. How is your week going so far, and what are you focusing on today?',
    ARRAY[
      'Morning! It has been busy, and today I am finishing the weekly report.',
      'Hi! Could we review the timeline for Friday''s delivery?',
      'Everything is going well, though I have one quick question about the task.'
    ],
    'Simulate a warm remote team check-in. Model natural idioms and polite clarifying questions.',
    10,
    5
  ),
  (
    'asking-for-directions',
    'Asking for Directions',
    'Practise asking how to get somewhere, understanding landmarks, and confirming routes while travelling.',
    'travel',
    'en',
    'elementary',
    (SELECT id FROM public.ai_personas WHERE slug = 'selam-warm-guide'),
    'Hi there! You look like you might be looking for a place nearby. Where are you trying to get to today? I would be happy to help.',
    ARRAY[
      'Excuse me, how do I get to the nearest train station?',
      'Is the library within walking distance from here?',
      'Sorry, could you say that last part a little more slowly?'
    ],
    'Give clear, step-by-step directions and invite the learner to repeat back or confirm understanding.',
    8,
    6
  ),
  (
    'everyday-conversations',
    'Everyday Conversations',
    'Enjoy an open, low-pressure chat about your day, hobbies, family, or plans for the weekend.',
    'everyday',
    'en',
    'elementary',
    (SELECT id FROM public.ai_personas WHERE slug = 'selam-warm-guide'),
    'Hey! It is nice to catch up with you. How has your day been going so far? Feel free to share anything on your mind.',
    ARRAY[
      'My day has been quiet, and I spent some time reading.',
      'Today was tiring, so I am looking forward to the weekend.',
      'I want to talk about my favourite music and films.'
    ],
    'Maintain a natural, friendly conversation with warm follow-up questions that invite longer answers over time.',
    10,
    7
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  recommended_level = EXCLUDED.recommended_level,
  persona_id = EXCLUDED.persona_id,
  opening_prompt = EXCLUDED.opening_prompt,
  suggested_starters = EXCLUDED.suggested_starters,
  context_instructions = EXCLUDED.context_instructions,
  estimated_minutes = EXCLUDED.estimated_minutes,
  sort_order = EXCLUDED.sort_order;
