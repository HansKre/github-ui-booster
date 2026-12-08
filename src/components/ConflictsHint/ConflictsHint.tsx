import { AlertIcon } from "@primer/octicons-react";
import { RestEndpointMethodTypes } from "@octokit/rest";
import React, { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cns } from "ts-type-safe";
import { fetchConflictingFiles } from "../../content/utils/fetchConflictingFiles";
import { ClosePopupButton } from "../ClosePopupButton";
import styles from "./ConflictsHint.module.scss";

type PullRequest =
  RestEndpointMethodTypes["pulls"]["list"]["response"]["data"][number];

type Props = {
  pr: PullRequest;
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; files: string[] };

export const ConflictsHint: React.FC<Props> = ({ pr }) => {
  const [isOpen, isOpenSet] = useState(false);
  const [state, stateSet] = useState<State>({ status: "idle" });
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLSpanElement>(null);

  const load = useCallback(async () => {
    stateSet({ status: "loading" });
    try {
      const files = await fetchConflictingFiles(pr);
      stateSet({ status: "done", files });
    } catch (error) {
      console.error("Error fetching conflicting files:", error);
      stateSet({ status: "error" });
    }
  }, [pr]);

  const toggle = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      // Portal content bubbles through the React tree, ignore clicks inside the popup
      if (
        !(event.target instanceof Node) ||
        !event.currentTarget.contains(event.target)
      ) {
        return;
      }
      if (isOpen) {
        isOpenSet(false);
        return;
      }
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setPosition({ top: rect.bottom, left: rect.left });
      }
      isOpenSet(true);
      if (state.status === "idle" || state.status === "error") void load();
    },
    [isOpen, state.status, load],
  );

  const closePopup = useCallback(() => {
    setTimeout(() => isOpenSet(false));
  }, []);

  return (
    <span
      ref={triggerRef}
      onClick={toggle}
      className={styles.trigger}
      title="This branch has conflicts that must be resolved"
      data-testid="ConflictsHint"
    >
      <AlertIcon
        size={16}
        className={cns(styles.icon, "completeness-indicator-problem")}
      />
      {isOpen &&
        createPortal(
          <div
            className={styles.popup}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              zIndex: 100000,
            }}
            data-testid="ConflictsHintPopup"
          >
            <ClosePopupButton onClick={closePopup} />
            <ConflictsList state={state} />
          </div>,
          document.body,
        )}
    </span>
  );
};

type ListProps = { state: State };

const ConflictsList: React.FC<ListProps> = ({ state }) => {
  if (state.status === "idle" || state.status === "loading") {
    return <span>Loading…</span>;
  }
  if (state.status === "error") return <span>Failed to load files</span>;
  if (state.files.length === 0) {
    return <span>No conflicting files</span>;
  }
  return (
    <>
      <strong>Conflicting files</strong>
      <ul className={styles.list} data-testid="ConflictsHintList">
        {state.files.map((file) => (
          <li key={file}>{file}</li>
        ))}
      </ul>
    </>
  );
};
