export type LogAnalysis = {
  success: boolean;
  analysis: {
    primary_issue: string;
    secondary_issues: string[];
    severity: "critical" | "high" | "medium" | "low" | string;
    confidence: number;
    evidence: string[];
    explanation: string;
    next_steps: string[];
  };
};

export const MOCK_ANALYSIS: LogAnalysis = {
  success: true,
  analysis: {
    primary_issue: "Database connection refused",
    secondary_issues: ["Failed to open database connection"],
    severity: "critical",
    confidence: 0.9,
    evidence: [
      "java.sql.SQLException: Connection refused at org.postgresql.core.ConnectionFactory.openConnection(ConnectionFactory.java:49)",
    ],
    explanation:
      "The application is unable to establish a connection to the database, likely due to the database being down, network issues, or incorrect database credentials. This is causing a cascade of failures in the application.",
    next_steps: [
      "Verify the database server status and try to connect to it manually",
      "Check the network connectivity between the application server and the database server",
      "Review the database credentials and configuration in the application",
    ],
  },
};

