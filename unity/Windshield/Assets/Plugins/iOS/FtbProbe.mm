// The process's memory as iOS counts it against the app (its physical
// footprint, what Xcode's memory gauge shows and what jetsam judges),
// for the windshield spike's readout. Called from Probe.cs.
#import <mach/mach.h>

extern "C" double FtbFootprintMB()
{
    task_vm_info_data_t info;
    mach_msg_type_number_t count = TASK_VM_INFO_COUNT;
    kern_return_t kr = task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&info, &count);
    if (kr != KERN_SUCCESS) return -1;
    return (double)info.phys_footprint / (1024.0 * 1024.0);
}
