import { create } from "zustand";

export type CommitDraft = {
  summary: string;
  description: string;
  coAuthorsText?: string;
  showCoAuthors?: boolean;
};

/**
 * In-memory drafts keyed by repository, retained across tab switches and
 * amend sessions. Undoing a commit can also seed a draft here.
 */
export const useCommitDrafts = create<{
  drafts: Record<string, CommitDraft>;
  set: (repo: string, draft: CommitDraft) => void;
  clear: (repo: string) => void;
}>((set) => ({
  drafts: {},
  set: (repo, draft) => set((s) => ({ drafts: { ...s.drafts, [repo]: draft } })),
  clear: (repo) =>
    set((s) => {
      const drafts = { ...s.drafts };
      delete drafts[repo];
      return { drafts };
    }),
}));
