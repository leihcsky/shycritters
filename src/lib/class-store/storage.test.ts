import { describe, expect, it } from "vitest";
import { ClassStore, createDefaultClass } from "./storage";

describe("class-store", () => {
  it("starts with My Class", () => {
    const store = new ClassStore();
    expect(store.listClasses()[0]).toMatchObject({
      id: "default",
      name: createDefaultClass().name,
    });
    expect(store.getActiveClassId()).toBe("default");
  });

  it("creates and switches classes in memory", () => {
    const store = new ClassStore();
    const created = store.createClass("Period 2");
    expect("id" in created).toBe(true);
    if ("error" in created) throw new Error(created.error);
    expect(store.setActiveClass(created.id)).toBe(true);
    expect(store.getActiveClassId()).toBe(created.id);
  });

  it("refuses deleting the default class", () => {
    const store = new ClassStore();
    expect(store.deleteClass("default")).toBe(false);
  });
});
