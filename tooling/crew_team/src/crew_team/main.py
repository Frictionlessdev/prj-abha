#!/usr/bin/env python
import json
import os
import sys
import warnings

from crew_team.crew import CrewTeam

warnings.filterwarnings("ignore", category=SyntaxWarning, module="pysbd")

# This main file is intended to be a way for you to run your
# crew locally, so refrain from adding unnecessary logic into this file.
#
# SMOKE_TEST_INPUTS below is a trivial bootstrap check, not a real Plane
# task - it proves the crew loads, the human_input gate on draft_plan
# actually pauses, and the sequential flow completes, without touching real
# Sprint-1 scope. For a real Plane task, set CREW_TASK_INPUTS_JSON to a JSON
# object with the same shape (task_id/title/description/acceptance_criteria/
# dod) before running `crewai run` - see README.md.

SMOKE_TEST_INPUTS = {
    "task_id": "SMOKE-0",
    "title": "Smoke test: crew bootstrap",
    "description": (
        "This is not a real Plane task. Confirm you can read docs/CLAUDE-v1.2.md with "
        "the read_repo_file tool and produce a one-paragraph plan. Do not write or "
        "change any files for this smoke test."
    ),
    "acceptance_criteria": "The plan explicitly states that docs/CLAUDE-v1.2.md was read.",
    "dod": "N/A - smoke test only, no code change expected.",
}


def _load_inputs() -> dict:
    raw = os.environ.get("CREW_TASK_INPUTS_JSON")
    return json.loads(raw) if raw else SMOKE_TEST_INPUTS


def run():
    """
    Run the crew.
    """
    inputs = _load_inputs()

    try:
        CrewTeam().crew().kickoff(inputs=inputs)
    except Exception as e:
        raise Exception(f"An error occurred while running the crew: {e}")


def train():
    """
    Train the crew for a given number of iterations.
    """
    inputs = _load_inputs()
    try:
        CrewTeam().crew().train(n_iterations=int(sys.argv[1]), filename=sys.argv[2], inputs=inputs)

    except Exception as e:
        raise Exception(f"An error occurred while training the crew: {e}")

def replay():
    """
    Replay the crew execution from a specific task.
    """
    try:
        CrewTeam().crew().replay(task_id=sys.argv[1])

    except Exception as e:
        raise Exception(f"An error occurred while replaying the crew: {e}")

def test():
    """
    Test the crew execution and returns the results.
    """
    inputs = _load_inputs()

    try:
        CrewTeam().crew().test(n_iterations=int(sys.argv[1]), eval_llm=sys.argv[2], inputs=inputs)

    except Exception as e:
        raise Exception(f"An error occurred while testing the crew: {e}")

def run_with_trigger():
    """
    Run the crew with trigger payload.
    """
    if len(sys.argv) < 2:
        raise Exception("No trigger payload provided. Please provide JSON payload as argument.")

    try:
        trigger_payload = json.loads(sys.argv[1])
    except json.JSONDecodeError:
        raise Exception("Invalid JSON payload provided as argument")

    inputs = {**_load_inputs(), "crewai_trigger_payload": trigger_payload}

    try:
        result = CrewTeam().crew().kickoff(inputs=inputs)
        return result
    except Exception as e:
        raise Exception(f"An error occurred while running the crew with trigger: {e}")
