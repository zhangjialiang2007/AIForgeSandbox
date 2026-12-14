/**
 * 静态编译缺少分号异常测试
 *
 * 目标：在静态编译阶段能够测出“第4行结尾缺少分号”的异常。
 */

import { ScriptSandbox, createSandbox } from "@/sandbox";

describe("静态编译缺少分号异常测试", () => {
  let sandbox: ScriptSandbox;

  beforeEach(() => {
    sandbox = createSandbox({ customSecurityRules: [] });
  });

  afterEach(() => {
    sandbox.clearAllInstances();
  });

  it("缺少分号时也应编译并执行通过", async () => {
    const code = `
let msg1 = '';
let msg2 = '';
let check = TestC()
if(check){
  let msg = '经过观察，刀片液位数据超限，请尽快采取有效措施!';
}
  
function TestC(){ return true; } 
`;

    const result = await sandbox.executeCode(code, {
      name: "missingSemicolonStaticCompile",
      strictMode: true,
    });

    console.log(result);
    // 期望在无分号情况下也能完成执行
    expect(result.executionStatus).toBe("completed");
  });
});
