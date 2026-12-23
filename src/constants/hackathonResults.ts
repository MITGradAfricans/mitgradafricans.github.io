import { HackathonResults } from "../services/hackathonVoting";

/**
 * After the event, copy the published results here. They then stay on the page
 * once the voting database is paused or deleted. While this is null, the page
 * asks the database, which returns nothing until organisers publish.
 */
export const savedResults: HackathonResults | null = null;
