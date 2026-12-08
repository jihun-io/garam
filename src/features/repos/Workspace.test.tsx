import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { RepositoryEntry } from "../../ipc";
import { renderWithQuery } from "../../test/renderWithQuery";
import { DEFAULT_SETTINGS } from "../settings/api";
import { useCommitDrafts } from "../changes/commitDraftStore";
import { Workspace } from "./Workspace";

const responses: Record<string, unknown> = {
  statusGet: {
    branch: { head: "main", oid: "abc", upstream: "origin/main", ahead: 1, behind: 0 },
    files: [],
    unpushedTags: [],
  },
  branchList: [],
  historyList: [],
  remoteInfo: {
    remotes: [{ name: "origin", url: "https://example.com/repo.git" }],
    defaultRemote: "origin",
    lastFetchedAt: Math.floor(Date.now() / 1000),
  },
  identityGet: {
    effective: { name: "Me", email: "me@example.com" },
    local: { name: null, email: null },
    inherited: { name: "Me", email: "me@example.com" },
  },
};

// Every command answers with its canned response, or null.
vi.mock("../../ipc/bindings", () => ({
  commands: new Proxy(
    {},
    {
      get: (_, name: string) => async () =>
        // settingsGet can't fail, so it returns the value itself.
        name === "settingsGet"
          ? DEFAULT_SETTINGS
          : name === "githubAccounts"
            ? { accounts: [], authorizationSettingsUrl: "" }
            : { status: "ok", data: responses[name] ?? null },
    },
  ),
}));

const repo: RepositoryEntry = {
  name: "garam",
  path: "/Users/me/garam",
  missing: false,
  addedAt: 0,
  lastOpenedAt: 0,
  account: null,
  editor: null,
};

describe("Workspace", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useCommitDrafts.setState({ drafts: {} });
  });

  it("retains the commit message after visiting the history tab", async () => {
    const user = userEvent.setup();
    renderWithQuery(<Workspace repositories={[repo]} selected={repo} />);
    await user.type(await screen.findByLabelText("Summary"), "Keep this draft");
    await user.type(screen.getByLabelText("Description"), "Still writing");
    await user.click(screen.getByRole("tab", { name: "History" }));
    expect(screen.queryByLabelText("Summary")).not.toBeInTheDocument();
    await user.click(await screen.findByRole("tab", { name: "Changes" }));
    expect(await screen.findByLabelText("Summary")).toHaveValue("Keep this draft");
    expect(screen.getByLabelText("Description")).toHaveValue("Still writing");
  });

  it("renders the repository toolbar without React key warnings", async () => {
    const consoleError = vi.spyOn(console, "error");
    renderWithQuery(<Workspace repositories={[repo]} selected={repo} />);

    expect(await screen.findByRole("button", { name: "Current branch main" })).toBeVisible();
    expect(await screen.findByRole("button", { name: /Push origin/ })).toBeVisible();
    const keyWarnings = consoleError.mock.calls.filter((args) =>
      String(args[0]).includes("same key"),
    );
    expect(keyWarnings).toEqual([]);
  });
});
