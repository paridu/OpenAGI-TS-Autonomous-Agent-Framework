
import { LifecycleStage, ExecutionState, Task, MatrixItem } from "../../types";
import { Planner } from "./Planner";
import { llmSearch, llmReason } from "../llm/geminiAdapter";
import { Type } from "@google/genai";

export class Admin {
  private planner: Planner;
  private onUpdate: (state: Partial<ExecutionState>) => void;

  constructor(onUpdate: (state: Partial<ExecutionState>) => void) {
    this.planner = new Planner();
    this.onUpdate = onUpdate;
  }

  private log(stage: LifecycleStage, message: string, data?: any) {
    this.onUpdate({
      logs: [{ timestamp: Date.now(), stage, message, data }]
    });
  }

  async autoPilot() {
    this.onUpdate({ isProcessing: true, currentStage: LifecycleStage.AUTO_INIT, tasks: [], matrix: [], logs: [] });
    this.log(LifecycleStage.AUTO_INIT, "กำลังค้นหาหุ้นที่มีความเคลื่อนไหวสูงสุดเพื่อทำ Eisenhower Matrix...");
    
    try {
      const trendPrompt = `วิเคราะห์ตลาดวันนี้และเลือกหุ้นมา 4-6 ตัวที่มีคุณสมบัติแตกต่างกัน (เช่น หุ้นปั่น, หุ้นพื้นฐานแกร่ง, หุ้นกำลังพักตัว) 
      เพื่อให้ระบบนำมาทำ Eisenhower Matrix เปรียบเทียบความเร่งด่วนและความสำคัญ 
      กรุณาสรุปเป้าหมายสั้นๆ เป็นภาษาไทย เช่น "วิเคราะห์และจัดกลุ่มหุ้น AAPL, TSLA, NVDA, GME, KO เข้าสู่ Eisenhower Matrix"`;
      
      const { text: autoGoal } = await llmSearch(trendPrompt, "คุณคือหัวหน้านักกลยุทธ์การลงทุน");
      
      this.log(LifecycleStage.RECEIVE_GOAL, `เป้าหมายเชิงรุก: ${autoGoal}`);
      await this.run(autoGoal);
    } catch (error: any) {
      this.log(LifecycleStage.DECIDE_NEXT_STEP, `ระบบล้มเหลว: ${error.message}`);
      this.onUpdate({ isProcessing: false });
    }
  }

  async run(goal: string) {
    this.onUpdate({ goal, isProcessing: true, currentStage: LifecycleStage.RECEIVE_GOAL, matrix: [] });

    try {
      this.log(LifecycleStage.PLAN, "กำลังวางโครงสร้างการวิเคราะห์เพื่อแยกประเภทหุ้น...");
      const tasks = await this.planner.decomposeGoal(goal);
      this.onUpdate({ tasks, currentStage: LifecycleStage.DECOMPOSE });

      const completedTasks = await this.executionLoop(tasks);
      await this.generateMatrix(completedTasks);
    } catch (error: any) {
      this.log(LifecycleStage.DECIDE_NEXT_STEP, `เกิดข้อผิดพลาด: ${error.message}`);
      this.onUpdate({ isProcessing: false });
    }
  }

  private async executionLoop(initialTasks: Task[]): Promise<Task[]> {
    let tasks = [...initialTasks];
    this.onUpdate({ tasks });

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      tasks[i] = { ...task, status: 'running' };
      this.onUpdate({ tasks: [...tasks], currentStage: LifecycleStage.EXECUTE });
      this.log(LifecycleStage.EXECUTE, `กำลังประมวลผล: ${task.title}`);
      
      try {
        const { text: result, sources } = await llmSearch(
          `วิจัยข้อมูลสำหรับ: ${task.description}. เน้นข้อมูลที่บ่งบอกถึง "ความสำคัญต่อพอร์ต (Importance)" และ "ความเร่งด่วนของจังหวะเวลา (Urgency)"`, 
          "คุณคือ AI นักวิเคราะห์หุ้นเชิงลึก"
        );
        
        tasks[i] = { ...tasks[i], status: 'completed', output: result, sources };
        this.onUpdate({ tasks: [...tasks] });
      } catch (err) {
        tasks[i] = { ...tasks[i], status: 'failed' };
        this.onUpdate({ tasks: [...tasks] });
      }
    }
    return tasks;
  }

  private async generateMatrix(completedTasks: Task[]) {
    this.onUpdate({ currentStage: LifecycleStage.GENERATE_MATRIX });
    this.log(LifecycleStage.GENERATE_MATRIX, "กำลังสรุปผลวิเคราะห์เข้าสู่ Eisenhower Matrix...");

    const outputs = completedTasks.map(t => `${t.title}: ${t.output}`).join("\n\n");
    const matrixSchema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          symbol: { type: Type.STRING },
          quadrant: { type: Type.INTEGER, description: "1: Do Now, 2: Plan, 3: Delegate/Watch, 4: Avoid" },
          reason: { type: Type.STRING },
          action: { type: Type.STRING }
        },
        required: ["symbol", "quadrant", "reason", "action"]
      }
    };

    const prompt = `จากข้อมูลการวิเคราะห์ต่อไปนี้:\n${outputs}\n\nจงจัดกลุ่มหุ้นทั้งหมดลงใน Eisenhower Matrix (1-4) 
    โดยใช้เกณฑ์:
    - Quadrant 1 (สำคัญมาก & เร่งด่วน): พื้นฐานดี + มีสัญญาณซื้อทันที
    - Quadrant 2 (สำคัญแต่ไม่เร่งด่วน): พื้นฐานดี + ถือยาวสะสมได้
    - Quadrant 3 (ไม่สำคัญแต่เร่งด่วน): หุ้นเก็งกำไรระยะสั้นตามข่าว
    - Quadrant 4 (ไม่สำคัญ & ไม่เร่งด่วน): หุ้นเสี่ยงสูง พื้นฐานไม่ดี หรือสัญญาณลบ`;

    try {
      const matrixData = await llmReason(prompt, "คุณคือหัวหน้าฝ่ายจัดพอร์ตการลงทุนที่เฉียบคม", matrixSchema);
      this.onUpdate({ matrix: matrixData, isProcessing: false, currentStage: LifecycleStage.REFLECT });
      this.log(LifecycleStage.REFLECT, "Eisenhower Matrix พร้อมใช้งานแล้ว");
    } catch (e) {
      this.log(LifecycleStage.DECIDE_NEXT_STEP, "ไม่สามารถสร้าง Matrix ได้");
      this.onUpdate({ isProcessing: false });
    }
  }
}
