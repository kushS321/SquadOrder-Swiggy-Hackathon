import { McpSwiggyProvider } from "./McpSwiggyProvider";
import { MockSwiggyProvider } from "./MockSwiggyProvider";
import type { SwiggyProvider } from "./SwiggyProvider";

export function getSwiggyProvider(): SwiggyProvider {
  if (process.env.SWIGGY_MODE === "mcp") {
    return new McpSwiggyProvider();
  }
  return new MockSwiggyProvider();
}
