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

  it("creates and switches classes in memory", async () => {
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem() {
        return null;
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {},
    });
    const created = await store.createClass("Period 2");
    expect("id" in created).toBe(true);
    if ("error" in created) throw new Error(created.error);
    const switched = store.setActiveClass(created.id);
    expect(switched.ok).toBe(true);
    expect(store.getActiveClassId()).toBe(created.id);
  });

  it("refuses deleting the default class", async () => {
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem() {
        return null;
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {},
    });
    const result = await store.deleteClass("default");
    expect(result.ok).toBe(false);
  });
});
