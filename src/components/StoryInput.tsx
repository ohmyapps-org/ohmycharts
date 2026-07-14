import type { Story } from "../core/types";

interface StoryInputProps {
  stories: Story[];
  onChange: (stories: Story[]) => void;
  readonly?: boolean;
}

export function StoryInput({ stories, onChange, readonly = false }: StoryInputProps) {
  const addStory = () => {
    const next: Story = {
      id: crypto.randomUUID(),
      title: "",
      points: 1,
    };
    onChange([...stories, next]);
  };

  const removeStory = (id: string) => {
    onChange(stories.filter((s) => s.id !== id));
  };

  const updateStory = (id: string, update: Partial<Story>) => {
    onChange(stories.map((s) => (s.id === id ? { ...s, ...update } : s)));
  };

  const total = stories.reduce((s, st) => s + st.points, 0);

  return (
    <div className="space-y-3">
      {stories.length === 0 && !readonly && (
        <p className="text-sm text-navy-500 text-center py-6">
          No stories yet. Add one to get started.
        </p>
      )}

      {stories.map((story) => (
        <div key={story.id} className="flex items-center gap-3">
          {readonly ? (
            <span className="flex-1 text-sm text-navy-900">{story.title}</span>
          ) : (
            <input
              type="text"
              value={story.title}
              onChange={(e) => updateStory(story.id, { title: e.target.value })}
              placeholder="Story title"
              className="flex-1 border border-navy-200 rounded-lg px-3 py-2.5 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent transition-shadow duration-150"
            />
          )}
          <div className="flex items-center gap-1">
            {readonly ? (
              <span className="inline-flex items-center justify-center min-w-[2.5rem] h-8 rounded bg-navy-200/30 text-sm font-mono font-medium text-navy-700 px-2">
                {story.points}
              </span>
            ) : (
              <input
                type="number"
                min={1}
                value={story.points}
                onChange={(e) =>
                  updateStory(story.id, { points: Math.max(1, Number(e.target.value)) })
                }
                className="w-20 border border-navy-200 rounded-lg px-2 py-2.5 text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent transition-shadow duration-150"
              />
            )}
            <span className="text-xs text-navy-400 w-5">pts</span>
          </div>
          {!readonly && (
            <button
              type="button"
              onClick={() => removeStory(story.id)}
              className="text-navy-400 hover:text-red-500 transition-colors p-1"
              aria-label="Remove story"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M4 4L12 12M12 4L4 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      ))}

      <div className="flex items-center justify-between pt-2">
        <div className="text-sm text-navy-500">
          Total: <span className="font-mono font-semibold text-navy-900">{total}</span> points
        </div>
        {!readonly && (
          <button
            type="button"
            onClick={addStory}
            className="text-sm font-medium text-navy-700 hover:text-navy-900 transition-colors"
          >
            + Add story
          </button>
        )}
      </div>
    </div>
  );
}
