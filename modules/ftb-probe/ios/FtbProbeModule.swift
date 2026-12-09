// The app's memory, for the windshield spike's readout (components/
// flightgame/outside/unity): its physical footprint, which Xcode's memory
// gauge shows and iOS ends an app on, and what is left before that limit;
// and the phone's heat (ProcessInfo's thermal state: 0 nominal, 1 fair,
// 2 serious, 3 critical) and Low Power Mode, either of which can hold a
// view to 30 frames a second.
import Darwin
import ExpoModulesCore
import os

public class FtbProbeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FtbProbe")

    Function("footprintMB") { () -> Double in
      var info = task_vm_info_data_t()
      var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
      let kr = withUnsafeMutablePointer(to: &info) {
        $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
          task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
        }
      }
      return kr == KERN_SUCCESS ? Double(info.phys_footprint) / 1_048_576.0 : -1
    }

    Function("availableMB") { () -> Double in
      return Double(os_proc_available_memory()) / 1_048_576.0
    }

    Function("thermalState") { () -> Int in
      return ProcessInfo.processInfo.thermalState.rawValue
    }

    Function("lowPowerMode") { () -> Bool in
      return ProcessInfo.processInfo.isLowPowerModeEnabled
    }
  }
}
