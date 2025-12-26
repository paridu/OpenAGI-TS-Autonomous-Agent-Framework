
import { LifecycleStage, ExecutionState, Task } from "../../types";
import { Planner } from "./Planner";
import { llmSearch, llmReason } from "../llm/geminiAdapter";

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
    this.onUpdate({ isProcessing: true, currentStage: LifecycleStage.AUTO_INIT, tasks: [], logs: [] });
    this.log(LifecycleStage.AUTO_INIT, "กำลังค้นหาหุ้น S&P 500 ที่มีสัญญาณเด่นที่สุดในวันนี้...");
    
    try {
      const trendPrompt = `วิเคราะห์ตลาดวันนี้และเลือกหุ้น S&P 500 มา 3-5 ตัวที่มีความเคลื่อนไหวน่าสนใจที่สุด 
      กำหนดเป้าหมายการลงทุนที่ชัดเจน โดยระบุชื่อหุ้นและสิ่งที่ต้องทำ (ซื้อ/ขาย/ถือ) เพื่อให้เอไอวิจัยเชิงลึกต่อได้ 
      กรุณาสรุปเป้าหมายสั้นๆ เป็นภาษาไทย เช่น "วิเคราะห์สัญญาณ ซื้อ หุ้น NVDA และ AAPL ในวันนี้"`;
      
      const { text: autoGoal } = await llmSearch(trendPrompt, "คุณคือหัวหน้านักกลยุทธ์การลงทุนที่เน้นผลกำไรและคำแนะนำที่ชัดเจน (Actionable Advice)");
      
      this.log(LifecycleStage.RECEIVE_GOAL, `เป้าหมายเชิงรุก: ${autoGoal}`);
      await this.run(autoGoal);
    } catch (error: any) {
      this.log(LifecycleStage.DECIDE_NEXT_STEP, `ระบบออโต้ไพลอตล้มเหลว: ${error.message}`);
      this.onUpdate({ isProcessing: false });
    }
  }

  async run(goal: string) {
    this.onUpdate({ goal, isProcessing: true, currentStage: LifecycleStage.RECEIVE_GOAL });

    try {
      this.log(LifecycleStage.PLAN, "กำลังวางโครงสร้างการตัดสินใจ ซื้อ/ขาย/ถือ...");
      this.onUpdate({ currentStage: LifecycleStage.PLAN });
      
      const tasks = await this.planner.decomposeGoal(goal);
      this.onUpdate({ tasks, currentStage: LifecycleStage.DECOMPOSE });
      this.log(LifecycleStage.DECOMPOSE, `สร้างแผนงานวิเคราะห์ ${tasks.length} ขั้นตอน`);

      await this.executionLoop(tasks);
    } catch (error: any) {
      this.log(LifecycleStage.DECIDE_NEXT_STEP, `เกิดข้อผิดพลาด: ${error.message}`);
      this.onUpdate({ isProcessing: false });
    }
  }

  private async executionLoop(initialTasks: Task[]) {
    let tasks = [...initialTasks];
    this.onUpdate({ tasks });

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      this.onUpdate({ currentStage: LifecycleStage.EXECUTE });
      
      tasks[i] = { ...task, status: 'running' };
      this.onUpdate({ tasks: [...tasks] });
      
      this.log(LifecycleStage.EXECUTE, `กำลังวิเคราะห์สัญญาณ: ${task.title}`);
      
      try {
        const { text: result, sources } = await llmSearch(
          `ภารกิจ: ${task.description}. 
          คำสั่ง: สรุปผลลัพธ์ให้เข้าใจง่ายที่สุด โดยต้องมีหัวข้อ "คำแนะนำวันนี้:" (ระบุว่า ซื้อ, ขาย หรือ ถือ) 
          พร้อมบอก "เหตุผลสั้นๆ" และ "ราคาที่ควรขยับ" (ถ้ามี) สื่อสารเป็นภาษาไทยแบบสรุปเข้มข้น`, 
          "คุณคือ AI นักวิเคราะห์หุ้นที่ให้คำแนะนำตรงไปตรงมา ไม่กำกวม"
        );
        
        tasks[i] = { ...tasks[i], status: 'completed', output: result, sources };
        this.onUpdate({ tasks: [...tasks] });
        this.log(LifecycleStage.OBSERVE, `เสร็จสิ้นภารกิจ ${task.title} พบข้อมูลสำคัญสำหรับการตัดสินใจ`);
      } catch (err) {
        tasks[i] = { ...tasks[i], status: 'failed' };
        this.onUpdate({ tasks: [...tasks] });
      }
    }

    this.onUpdate({ currentStage: LifecycleStage.REFLECT });
    this.log(LifecycleStage.REFLECT, "สรุปกลยุทธ์ทำกำไรวันนี้เรียบร้อยแล้ว ตรวจสอบที่กราฟงาน");
    this.onUpdate({ isProcessing: false, currentStage: LifecycleStage.DECIDE_NEXT_STEP });
  }
}
