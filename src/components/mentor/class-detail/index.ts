// Export all class detail components
export { default as ClassHeader } from "./ClassHeader";
export { default as ClassStatsCard } from "./ClassStatsCard";
export { default as StudentList } from "./StudentList";
export { default as GroupChat } from "./GroupChat";
export { default as PersonalChat } from "./PersonalChat";
export { default as ChatMessage } from "./ChatMessage";

// Export types
export type { ChatMessage as ChatMessageType, Student, ClassData, MentorClass, CurrentMentor, ClassTheme } from "./types";

// Export utilities
export * from "./utils";

// Export mock data
export * from "./mockData";
