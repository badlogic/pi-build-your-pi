// "Build your Pi"'s session part: a real session made in Global (a workspace inside it), what Global holds flowing
// down into it, its agent (a thing of its own) moving in, then the session itself, embedded, to send it a first message.

import { BACKGROUND_CONTEXT, type ThingListRow, type WorkspaceId } from "@earendil-works/p4/v1";
import { AgentKind, SessionWorkspace } from "@earendil-works/p4/v1/sessions";
import { Project } from "@earendil-works/p4/v1/coding";
import { WidgetKind } from "@earendil-works/p4/v1/html-widgets";
import { InstructionsKind } from "@earendil-works/p4/v1/prompt";
import { CodingToolsKind } from "@earendil-works/p4/v1/tools";
import { HostedView, useMakeIn, useThings, useWorkspace, type WholeHold } from "@earendil-works/p4/v1/web";
import { useEffect, useRef, useState } from "react";
import styles from "./concepts.module.css";

const NO_READ = [] as const;

/**
 * The session the walk-through made in `pi`: from the address (`&session=`, so a reload or a jump keeps it), else made
 * once `make` is true (Global's Make for a session: the reader's own, as the coding app's start makes one).
 */
export function useFirstSession(pi: WorkspaceId, make: boolean, name: string): WorkspaceId | undefined {
	const [session, setSession] = useState<WorkspaceId | undefined>(
		() => (new URLSearchParams(location.search).get("session") as WorkspaceId | null) ?? undefined,
	);
	const workspace = useWorkspace(pi, NO_READ);
	const maker = workspace.kind === "ready" ? workspace.held.can.make : undefined;
	const asked = useRef(false);
	useEffect(() => {
		if (!make || session !== undefined || maker === undefined || asked.current) return;
		asked.current = true;
		void maker
			.makeWorkspace({ kind: SessionWorkspace.name, name, input: { nameFromFirstMessage: true } }, BACKGROUND_CONTEXT)
			.then(({ workspace: made }) => {
				setSession(made);
				const address = new URL(globalThis.location.href);
				address.searchParams.set("session", made);
				history.replaceState(history.state, "", address);
			});
	}, [make, session, maker, name]);
	return session;
}

/** Whether `session`'s agent thing is there, and its name. */
export function useAgent(pi: WorkspaceId, session: WorkspaceId | undefined): string | undefined {
	// Before there is a session, Global is asked (no agent lives there): a hook is called the same way every render.
	const listed: WholeHold<ThingListRow> = useThings(session ?? pi, { kind: AgentKind });
	if (session === undefined || listed.kind !== "ready") return undefined;
	return listed.rows.find((row) => row.from === null)?.name;
}

/**
 * The session itself, as it shows in a tab: its conversation and composer, the composer's draft set to `prefill` (typed
 * into it as a person would: the composer's draft is its own), replacing what it held; none with an empty `prefill`.
 */
export function EmbeddedSession({ session, prefill }: { readonly session: WorkspaceId; readonly prefill: string }) {
	const box = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (prefill === "") return;
		let tries = 0;
		const timer = setInterval(() => {
			const field = box.current?.querySelector<HTMLElement>('[contenteditable="true"], textarea');
			if (field === null || field === undefined) {
				if (++tries > 50) clearInterval(timer);
				return;
			}
			clearInterval(timer);
			// The step's message replaces whatever the draft held (the last step's, unsent).
			field.focus();
			document.execCommand("selectAll");
			document.execCommand("insertText", false, prefill);
		}, 100);
		return () => clearInterval(timer);
	}, [prefill]);
	return (
		<div className={styles.embedded} ref={box}>
			<HostedView onPiece={() => {}} piece={[]} target={{ kind: "workspace", workspace: session }} />
		</div>
	);
}

/** Hides Global's coding tools in `session` (the workspace's Hide), and whether they are hidden there. */
export function useToolsHidden(pi: WorkspaceId, session: WorkspaceId | undefined) {
	const listed = useThings(session ?? pi, { kind: CodingToolsKind });
	const row = session !== undefined && listed.kind === "ready" ? listed.rows[0] : undefined;
	const workspace = useWorkspace(session ?? pi, NO_READ);
	const hide = session !== undefined && workspace.kind === "ready" ? workspace.held.can.hide : undefined;
	return {
		hidden: row?.hidden === true,
		hide:
			hide === undefined || row === undefined
				? undefined
				: () => void hide.hideThing({ thing: row.thing, shown: false }, BACKGROUND_CONTEXT),
	};
}

/** The name of the newest widget living in `session` (the agent made it there), if any. */
export function useMade(pi: WorkspaceId, session: WorkspaceId | undefined): string | undefined {
	const listed = useThings(session ?? pi, { kind: WidgetKind });
	if (session === undefined || listed.kind !== "ready") return undefined;
	return listed.rows.filter((row) => row.from === null).at(-1)?.name;
}

/**
 * The walk-through's project in `pi`: from the address (`&project=`), else made by `make` (a project at `folder`, the
 * session then moved into it, one commit each, as the coding app's New project and Move do).
 */
export function useProject(pi: WorkspaceId, session: WorkspaceId | undefined, folder: string, name: string) {
	const [project, setProject] = useState<WorkspaceId | undefined>(
		() => (new URLSearchParams(location.search).get("project") as WorkspaceId | null) ?? undefined,
	);
	const workspace = useWorkspace(pi, NO_READ);
	const can = workspace.kind === "ready" ? workspace.held.can : undefined;
	const make =
		can?.make === undefined || can.move === undefined || session === undefined || project !== undefined
			? undefined
			: async () => {
					const made = await can.make!.makeWorkspace(
						{ kind: Project.name, name, input: { folder } },
						BACKGROUND_CONTEXT,
					);
					await can.move!.moveWorkspace({ workspace: session, to: made.workspace }, BACKGROUND_CONTEXT);
					setProject(made.workspace);
					const address = new URL(globalThis.location.href);
					address.searchParams.set("project", made.workspace);
					history.replaceState(history.state, "", address);
				};
	return { project, make };
}

/** The instructions living in `project` (their name), and how to add some with `text`. */
export function useProjectInstructions(pi: WorkspaceId, project: WorkspaceId | undefined, text: string, name: string) {
	const listed = useThings(project ?? pi, { kind: InstructionsKind });
	const makeIn = useMakeIn();
	const here = project !== undefined && listed.kind === "ready" ? listed.rows.find((row) => row.from === null) : undefined;
	return {
		name: here?.name,
		add:
			project === undefined || here !== undefined
				? undefined
				: () => void makeIn(project, InstructionsKind, { name, input: { text } }, BACKGROUND_CONTEXT),
	};
}
