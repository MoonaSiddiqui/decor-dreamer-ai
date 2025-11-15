-- Add cultural_style column to projects table
ALTER TABLE projects ADD COLUMN cultural_style text DEFAULT 'pakistani_modern';

-- Add heat_map_analysis to ai_analyses table
ALTER TABLE ai_analyses ADD COLUMN heat_map_analysis jsonb;

-- Add shopping_recommendations to ai_analyses table
ALTER TABLE ai_analyses ADD COLUMN shopping_recommendations jsonb;