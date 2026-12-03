-- Seed: categories, site settings, homepage, pages and starter projects built from the résumé.
-- Safe to re-run: uses stable slugs with on conflict.

insert into public.categories (name, slug, description, display_order, is_visible) values
  ('Films', 'films', 'Feature films and shorts, from the edit bay to the DCP.', 1, true),
  ('Series', 'series', 'Web series and episodic work across streaming platforms.', 2, true),
  ('Commercials', 'commercials', 'TVCs and brand films produced end to end.', 3, true),
  ('Post Production', 'post-production', 'Edit, VFX, colour, sound, HDR Dolby Vision and restoration.', 4, true),
  ('AI Experiments', 'ai-experiments', 'Generative pre-vis, storyboards and fully AI-produced films.', 5, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, display_order = excluded.display_order;

insert into public.site_settings (id, site_title, tagline, contact_email, phone, location, social, default_meta_title, default_meta_description, footer_text)
values (true, 'Rajmohan Anjapuly', 'AI Director · Senior Producer · Head of Post Production · Mumbai', 'rajmohanfilms@gmail.com', '+91 81695 10685', 'Andheri, Mumbai',
  '{"linkedin":"https://www.linkedin.com/in/rajmohananjapuly/","imdb":"https://www.imdb.com/name/nm7105793/","github":"https://github.com/rajmohananjapuly"}',
  'Rajmohan Anjapuly · Producer', 'Films, campaigns and the AI pipelines behind them. Ten years across Zee Studios, Creativeland and the Mumbai ad floor.',
  '© Rajmohan Anjapuly · Rajmohan Films')
on conflict (id) do nothing;

insert into public.homepage_settings (state, opening_text, intro_title, intro_body)
values
  ('draft', 'Films, campaigns, and the AI pipelines behind them.', 'Rajmohan Anjapuly', 'Ten years from the edit bay to the producer''s chair. Fifty-plus features, series and brand films delivered, and a generative workflow that gets the next one there faster.'),
  ('published', 'Films, campaigns, and the AI pipelines behind them.', 'Rajmohan Anjapuly', 'Ten years from the edit bay to the producer''s chair. Fifty-plus features, series and brand films delivered, and a generative workflow that gets the next one there faster.')
on conflict (state) do nothing;

insert into public.pages (slug, title, excerpt, body, display_order, show_in_nav, is_published) values
  ('about', 'About', 'AI director, producer, head of post.',
   E'Rajmohan Anjapuly is an AI Director, Senior Producer and Head of Post Production based in Mumbai.\n\nOver ten years he has delivered more than fifty features, web series and brand films, leading post at Zee Studios from 2019 to 2024 and producing campaigns for Pizza Hut, Uniqlo, Tata Tea, Godrej and Kotak at Creativeland Productions.\n\nHe moved the Zee Studios slate to an HDR Dolby Vision finish, restored *Gadar: Ek Prem Katha* for its 2023 re-release, and now directs AI films, including L&T Realty''s *Emotions Meet Engineering* (2026), with generative pre-visualisation and storyboarding built into the production pipeline.', 1, true, true),
  ('experience', 'Experience', 'From the edit bay to the producer''s chair.',
   E'## Creativeland Productions — Senior Producer & AI Director (2025 – present)\nEnd-to-end production for 20+ campaigns. Profit margin above 38%. Directs AI brand films, including L&T Realty (2026), with AI pre-visualisation in the pipeline.\n\n## Samsarah — Creative Consultant & Product Manager (2024 – 2025)\nAI content pipeline that lifted output by 40%. Led a fan-engagement app from UI/UX to delivery.\n\n## Ramesh Deo Production — Head of Post Production (2024 – 2025)\nShriram Finance and Rummy.com TVCs, the web series Gamerlog.\n\n## Zee Studios — Head of Post Production (2019 – 2024)\nPost on 20+ features, series and campaigns: Emergency, Vedaa, Berlin, Rocket Gang, Haddi, Hotel Mumbai, Dharavi Bank, Abhay. SDR to HDR Dolby Vision pipeline. Gadar restoration.\n\n## Essel Vision — Creative Consultant (2018 – 2019)\nBranded content for Yamaha, Red Bull, Big Bazaar and Castrol. Shot the Red Bull TV documentary *Ascent*.\n\n## Trigno Media — Editor, AD, Post Producer (2014 – 2018)\nEDUNGURU, Beauty With A Purpose for Times Group, *Dharam Sankat Mein*.', 2, true, true),
  ('philosophy', 'Creative Philosophy', 'Generative tools. A producer''s discipline.',
   E'Every tool in the pipeline, old or new, answers to the same three questions: does it serve the story, does it protect the schedule, and does it respect the budget.\n\nGenerative tools front-load decisions. When the client signs off on a key frame before a crew is booked, the shoot and the finish spend their time on craft instead of guesswork.\n\nFinishing is where a film earns its final 10%. HDR, sound and a clean DCP are not line items. They are the audience''s first impression.', 3, true, true),
  ('contact', 'Contact', 'Let''s make the next one.',
   E'Open to senior producing and head-of-post roles, AI pipeline consulting, and films that use generative tools well. Based in Mumbai, available anywhere.', 4, true, true),
  ('privacy', 'Privacy Policy', 'How this site handles your data.',
   E'This website does not set tracking cookies and does not sell personal data.\n\nIf you send a message through the contact form or by email, the details you provide are used only to reply to you.\n\nEmbedded players from Vimeo and YouTube may set their own cookies when you press play; see their privacy policies for details.', 5, false, true)
on conflict (slug) do update set title = excluded.title, excerpt = excluded.excerpt;

-- Starter projects (published, with external video links; add media in the Admin Studio).
with cat as (select slug, id from public.categories)
insert into public.projects (title, slug, category_id, year, short_description, full_description, client, production_company, role, status, is_featured, display_order, display_size, youtube_url, vimeo_url)
values
  ('Berlin', 'berlin', (select id from cat where slug = 'films'), 2024, 'Official trailer. Head of Post Production at Zee Studios.', 'Spy thriller set in 1990s Delhi. Full post-production supervision from offline edit to HDR Dolby Vision master and DCP.', 'Zee Studios', 'Zee Studios', 'Head of Post Production', 'published', true, 1, 'large', 'https://www.youtube.com/watch?v=IVfHV8gTH0Q', null),
  ('Haddi', 'haddi', (select id from cat where slug = 'films'), 2023, 'Official trailer. Head of Post Production.', 'Revenge drama starring Nawazuddin Siddiqui. Post supervision across edit, VFX, grade and delivery.', 'Zee Studios', 'Zee Studios', 'Head of Post Production', 'published', true, 2, 'medium', 'https://www.youtube.com/watch?v=SRhDjptowzE', null),
  ('Gadar: Ek Prem Katha', 'gadar-ek-prem-katha', (select id from cat where slug = 'post-production'), 2023, '4K restoration for the 2023 re-release.', 'Restoration of the 2001 classic for its theatrical re-release campaign.', 'Zee Studios', 'Zee Studios', 'Restoration lead', 'published', true, 3, 'wide', 'https://www.youtube.com/watch?v=JADZLy5HEPo', null),
  ('Shriram Finance', 'shriram-finance', (select id from cat where slug = 'commercials'), 2025, 'TVC. Post Producer, Ramesh Deo Production.', null, 'Shriram Finance', 'Ramesh Deo Production', 'Post Producer', 'published', false, 4, 'medium', 'https://www.youtube.com/watch?v=nmd6jpmORPs', null),
  ('AI Narrative Teaser', 'ai-narrative-teaser', (select id from cat where slug = 'ai-experiments'), 2025, 'An AI-driven narrative teaser on surveillance, identity and consciousness.', 'Conceptualised, edited and sound-designed with a traditional editing sensibility applied to generative footage.', null, 'Rajmohan Films', 'Concept · Edit · Sound design', 'published', true, 5, 'medium', null, 'https://vimeo.com/1098479024'),
  ('Abhay', 'abhay', (select id from cat where slug = 'series'), 2020, 'Crime series. Post Production Head and Unit Production Manager.', null, 'Zee5', 'Zee Studios', 'Post Production Head', 'published', false, 6, 'medium', null, null)
on conflict (slug) do nothing;

insert into public.project_credits (project_id, role, name, display_order)
select p.id, c.role, c.name, c.ord from public.projects p
join (values ('berlin', 'Director', 'Atul Sabharwal', 1), ('berlin', 'Head of Post Production', 'Rajmohan Anjapuly', 2),
             ('haddi', 'Director', 'Akshat Ajay Sharma', 1), ('haddi', 'Head of Post Production', 'Rajmohan Anjapuly', 2),
             ('ai-narrative-teaser', 'Concept, Edit, Sound', 'Rajmohan Anjapuly', 1)) as c(slug, role, name, ord) on c.slug = p.slug
where not exists (select 1 from public.project_credits pc where pc.project_id = p.id);

update public.homepage_settings h set featured_project_ids = (
  select array_agg(id order by display_order) from public.projects where is_featured and status = 'published'
), featured_category_ids = (select array_agg(id order by display_order) from public.categories where is_visible);
