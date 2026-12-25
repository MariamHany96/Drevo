-- The coach's marks for a completed lesson, by skill: {"sk-1": 4}. The student's skill passport reads them.
ALTER TABLE sessions ADD COLUMN skill_scores_json TEXT NOT NULL DEFAULT '{}';
