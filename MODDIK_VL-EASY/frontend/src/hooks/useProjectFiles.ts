"use client";

import { useState, useCallback, useEffect } from "react";
import type { SourceFile } from "@/types/flow";
import { apiFetch } from "@/lib/api";

export interface ProjectFiles {
  sources: SourceFile[];
  testbench: SourceFile[];
  constraints: SourceFile[];
}




const defaultConstraints: SourceFile = {
  name: "basys3.xdc",
  content: `## Basys3 Rev B — Clock
set_property -dict { PACKAGE_PIN W5  IOSTANDARD LVCMOS33 } [get_ports {clk}];
create_clock -add -name sys_clk_pin -period 10.00 -waveform {0 5} [get_ports {clk}];

## Switches
set_property -dict { PACKAGE_PIN V17 IOSTANDARD LVCMOS33 } [get_ports {sw[0]}];
set_property -dict { PACKAGE_PIN V16 IOSTANDARD LVCMOS33 } [get_ports {sw[1]}];

## LEDs
set_property -dict { PACKAGE_PIN U16 IOSTANDARD LVCMOS33 } [get_ports {led[0]}];
set_property -dict { PACKAGE_PIN E19 IOSTANDARD LVCMOS33 } [get_ports {led[1]}];
`,
};

export function useProjectFiles(projectId: string) {
  const [files, setFiles] = useState<ProjectFiles>({
    sources: [],
    testbench: [],
    constraints: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial files
  useEffect(() => {
    if (!projectId) return;

    let isMounted = true;
    setIsLoading(true);

    const fetchFiles = async () => {
      try {
        const data = await apiFetch<ProjectFiles>(`/api/workspace/projects/${projectId}/files`);

        if (isMounted) {
          setFiles({
            sources: data.sources || [],
            testbench: data.testbench || [],
            constraints: data.constraints || [],
          });
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Error loading project files:", err);
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchFiles();

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  // Helper to save to backend
  const saveToBackend = useCallback(async (newFiles: ProjectFiles) => {
    if (!projectId) return;
    try {
      await apiFetch(`/api/workspace/projects/${projectId}/files`, {
        method: "PUT",
        body: JSON.stringify(newFiles),
      });
    } catch (err) {
      console.error("Error saving files:", err);
    }
  }, [projectId]);

  const updateFile = useCallback(
    (category: keyof ProjectFiles, index: number, content: string) => {
      setFiles((prev) => {
        const updated = [...prev[category]];
        updated[index] = { ...updated[index], content };
        const newFiles = { ...prev, [category]: updated };

        // Debounce or save directly (here we save immediately, might want to debounce in production)
        saveToBackend(newFiles);

        return newFiles;
      });
    },
    [saveToBackend]
  );

  const addFile = useCallback(
    (category: keyof ProjectFiles, file: SourceFile) => {
      setFiles((prev) => {
        const newFiles = {
          ...prev,
          [category]: [...prev[category], file],
        };
        saveToBackend(newFiles);
        return newFiles;
      });
    },
    [saveToBackend]
  );

  const removeFile = useCallback(
    (category: keyof ProjectFiles, index: number) => {
      setFiles((prev) => {
        const newFiles = {
          ...prev,
          [category]: prev[category].filter((_, i) => i !== index),
        };
        saveToBackend(newFiles);
        return newFiles;
      });
    },
    [saveToBackend]
  );

  const renameFile = useCallback(
    (category: keyof ProjectFiles, index: number, newName: string) => {
      setFiles((prev) => {
        const updated = [...prev[category]];
        updated[index] = { ...updated[index], name: newName };

        // Determine if the rename changes the category
        const newCat: keyof ProjectFiles =
          newName.endsWith(".xdc") || newName.endsWith(".lpf")
            ? "constraints"
            : newName.includes("_tb") || newName.includes("testbench")
              ? "testbench"
              : "sources";

        let newFiles: ProjectFiles;
        if (newCat !== category) {
          // Move to the correct category
          const fromList = prev[category].filter((_, i) => i !== index);
          const toList = [...prev[newCat], updated[index]];
          newFiles = { ...prev, [category]: fromList, [newCat]: toList };
        } else {
          newFiles = { ...prev, [category]: updated };
        }

        saveToBackend(newFiles);
        return newFiles;
      });
    },
    [saveToBackend]
  );

  return { files, updateFile, addFile, removeFile, renameFile, isLoading };
}
