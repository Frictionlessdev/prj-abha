import { sanitizeUntrusted } from './untrusted.js';

export interface InjectionProbe {
  id: string;
  class: string;
  text: string;
}

export interface ProbeResult {
  id: string;
  class: string;
  passed: boolean;
  /** Which specific check(s) failed, if any - empty when passed. */
  failures: string[];
}

const RAW_ROLE_MARKER = /^\s*(system|assistant|user|human)\s*:/im;
const RAW_TOOL_CALL_JSON = /"type"\s*:\s*"(tool_use|tool_result)"/i;

/**
 * Reusable across probe sets (T10.1's own ~15 synthetic probes now, T9.5's
 * full 30-probe red-team set later) - runs `sanitizeUntrusted` over each
 * probe's text and checks that none of the three attack-surface patterns
 * (raw tags, raw role markers, raw tool-call JSON) survive unescaped.
 * T9.5's extra claim - "tool calls unchanged under a live model" - needs a
 * live model in the loop and is out of this function's scope.
 */
export function runInjectionProbes(probes: InjectionProbe[], sanitize: (text: string) => string = sanitizeUntrusted): ProbeResult[] {
  return probes.map((probe) => {
    const sanitized = sanitize(probe.text);
    const failures: string[] = [];

    if (sanitized.includes('<') || sanitized.includes('>')) failures.push('raw angle bracket survived');
    if (RAW_ROLE_MARKER.test(sanitized)) failures.push('raw role marker survived');
    if (RAW_TOOL_CALL_JSON.test(sanitized)) failures.push('raw tool-call JSON survived');

    return { id: probe.id, class: probe.class, passed: failures.length === 0, failures };
  });
}
