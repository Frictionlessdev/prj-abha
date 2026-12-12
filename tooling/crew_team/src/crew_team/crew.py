from crewai import Agent, Crew, Process, Task
from crewai.project import CrewBase, agent, crew, task
from crewai.agents.agent_builder.base_agent import BaseAgent
from crewai_tools import SerperDevTool

from crew_team.tools.repo_tools import (
    ListRepoDirTool,
    ReadRepoFileTool,
    RunAllowedCommandTool,
    WriteRepoFileTool,
)
from crew_team.tools.plane_tool import PlaneCommentTool, PlaneUpdateStatusTool

read_repo_file = ReadRepoFileTool()
list_repo_dir = ListRepoDirTool()
write_repo_file = WriteRepoFileTool()
run_allowed_command = RunAllowedCommandTool()
web_search = SerperDevTool()
plane_comment = PlaneCommentTool()
plane_update_status = PlaneUpdateStatusTool()


@CrewBase
class CrewTeam():
    """Abha PoC engineering-team crew.

    Plans a Plane task (engineering_lead), pauses for human approval
    (human_input on draft_plan - see docs/CLAUDE-v1.2.md rule 14), then
    implements and tests it across the Backend/Frontend/DevOps/Test roles.
    """

    agents: list[BaseAgent]
    tasks: list[Task]

    @agent
    def engineering_lead(self) -> Agent:
        return Agent(
            config=self.agents_config['engineering_lead'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, plane_comment, plane_update_status],
            verbose=True,
            cache=False,
        )

    @agent
    def backend_engineer(self) -> Agent:
        return Agent(
            config=self.agents_config['backend_engineer'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, write_repo_file, run_allowed_command, plane_comment, plane_update_status],
            verbose=True,
            cache=False,
        )

    @agent
    def frontend_engineer(self) -> Agent:
        return Agent(
            config=self.agents_config['frontend_engineer'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, write_repo_file, run_allowed_command, plane_comment, plane_update_status],
            verbose=True,
            cache=False,
        )

    @agent
    def devops_engineer(self) -> Agent:
        return Agent(
            config=self.agents_config['devops_engineer'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, write_repo_file, run_allowed_command, plane_comment, plane_update_status],
            verbose=True,
            cache=False,
        )

    @agent
    def product_manager(self) -> Agent:
        return Agent(
            config=self.agents_config['product_manager'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, web_search, plane_comment, plane_update_status],
            verbose=True,
            cache=False,
        )

    @agent
    def test_engineer(self) -> Agent:
        return Agent(
            config=self.agents_config['test_engineer'],  # type: ignore[index]
            tools=[read_repo_file, list_repo_dir, write_repo_file, run_allowed_command, plane_comment, plane_update_status],
            allow_delegation=True,  # can ask product_manager a functionality question, if needed
            verbose=True,
            cache=False,
        )

    @task
    def gather_requirement_context(self) -> Task:
        return Task(
            config=self.tasks_config['gather_requirement_context'],  # type: ignore[index]
        )

    @task
    def draft_plan(self) -> Task:
        return Task(
            config=self.tasks_config['draft_plan'],  # type: ignore[index]
        )

    @task
    def implement_backend(self) -> Task:
        return Task(
            config=self.tasks_config['implement_backend'],  # type: ignore[index]
        )

    @task
    def implement_frontend(self) -> Task:
        return Task(
            config=self.tasks_config['implement_frontend'],  # type: ignore[index]
        )

    @task
    def implement_devops(self) -> Task:
        return Task(
            config=self.tasks_config['implement_devops'],  # type: ignore[index]
        )

    @task
    def test_and_verify(self) -> Task:
        return Task(
            config=self.tasks_config['test_and_verify'],  # type: ignore[index]
        )

    @crew
    def crew(self) -> Crew:
        """Creates the Abha engineering-team crew."""
        return Crew(
            agents=self.agents,  # Automatically created by the @agent decorator
            tasks=self.tasks,  # Automatically created by the @task decorator
            process=Process.sequential,
            verbose=True,
            cache=False,
        )
