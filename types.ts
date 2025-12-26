
export enum AgentStatus {
  IDLE = 'IDLE',
  PLANNING = 'PLANNING',
  WORKING = 'WORKING',
  REFLECTING = 'REFLECTING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export enum LifecycleStage {
  AUTO_INIT = 'auto_init',
  RECEIVE_GOAL = 'receive_goal',
  PLAN = 'plan',
  DECOMPOSE = 'decompose',
  EXECUTE = 'execute',
  OBSERVE = 'observe',
  REFLECT = 'reflect',
  UPDATE_MEMORY = 'update_memory',
  DECIDE_NEXT_STEP = 'decide_next_step'
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo?: string;
  dependencies: string[]; // Task IDs
  status: 'pending' | 'running' | 'completed' | 'failed';
  output?: string;
  retryCount: number;
  sources?: GroundingSource[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isThinking?: boolean;
}

export interface MemoryEntry {
  timestamp: number;
  content: string;
  type: 'short' | 'long' | 'meta';
  success?: boolean;
}

export interface LogEntry {
  timestamp: number;
  stage: LifecycleStage;
  agentId?: string;
  message: string;
  data?: any;
}

export interface ExecutionState {
  goal: string;
  currentStage: LifecycleStage;
  tasks: Task[];
  logs: LogEntry[];
  memory: MemoryEntry[];
  isProcessing: boolean;
}
