
import { llmReason } from "../llm/geminiAdapter";
import { Task } from "../../types";
import { Type } from "@google/genai";

const PLANNING_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING },
      description: { type: Type.STRING },
      dependencies: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    },
    required: ["id", "title", "description", "dependencies"]
  }
};

export class Planner {
  async decomposeGoal(goal: string): Promise<Task[]> {
    const systemPrompt = `คุณคือหัวหน้านักวางแผนเชิงกลยุทธ์ (Senior Strategic Planner) 
    เป้าหมายของคุณคือสร้างขั้นตอนการทำงานที่นำไปสู่ "คำแนะนำการลงทุนวันนี้ที่ชัดเจน" 
    ห้ามตอบเป็นความเรียงยาวๆ แต่ให้แยกเป็นงานย่อย เช่น:
    1. ตรวจสอบกระแสข่าววันนี้
    2. วิเคราะห์ตัวเลขทางเทคนิคเบื้องต้น
    3. สรุปฟันธง: ซื้อ/ขาย/ถือ (ต้องเป็นงานสุดท้ายเสมอ)
    
    กรุณาใช้ชื่อเรื่องและคำอธิบายเป็นภาษาไทยที่กระชับ เข้าใจง่าย สำหรับนักลงทุนที่ต้องการความรวดเร็ว`;

    const prompt = `เป้าหมายการลงทุน: ${goal}\n\nกรุณาสร้างชุดงาน (Tasks) ที่เน้นการสรุปผลเพื่อการตัดสินใจ ซื้อ/ขาย/ถือ`;

    const rawTasks = await llmReason(prompt, systemPrompt, PLANNING_SCHEMA);

    return rawTasks.map((t: any) => ({
      ...t,
      status: 'pending',
      retryCount: 0
    }));
  }
}
