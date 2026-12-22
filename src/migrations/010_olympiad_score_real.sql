-- Республикалық олимпиаданың ресми бағалауы 0,1 ұпайға дейін бөлінеді (мысалы 3,3 + 0,2), сондықтан ұпай бөлшек сан.
ALTER TABLE olympiad_attempts
  ALTER COLUMN score TYPE double precision,
  ALTER COLUMN max_score TYPE double precision;
