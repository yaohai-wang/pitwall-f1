# Read cumulative CPU in milliseconds. Mach units require a timebase conversion.
import ctypes,struct,json,sys
lib=ctypes.CDLL('/usr/lib/libproc.dylib');lib.proc_pid_rusage.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_void_p]
class Timebase(ctypes.Structure):_fields_=[('numer',ctypes.c_uint32),('denom',ctypes.c_uint32)]
t=Timebase();ctypes.CDLL('/usr/lib/libSystem.B.dylib').mach_timebase_info(ctypes.byref(t));scale=t.numer/t.denom/1e6
lib.proc_pidinfo.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_uint64,ctypes.c_void_p,ctypes.c_int]
for line in sys.stdin:
 pid=int(line);b=ctypes.create_string_buffer(512)
 if lib.proc_pid_rusage(pid,2,b):raise OSError('CPU counter unavailable')
 threads=ctypes.create_string_buffer(8192);n=lib.proc_pidinfo(pid,6,0,threads,8192)
 tid=struct.unpack_from('Q',threads.raw)[0];info=ctypes.create_string_buffer(112)
 if lib.proc_pidinfo(pid,5,tid,info,112)!=112:raise OSError('thread CPU unavailable')
 print(json.dumps({'processMs':sum(struct.unpack_from('QQ',b.raw,16))*scale,'mainThreadMs':sum(struct.unpack_from('QQ',info.raw))/1e6,'threadId':tid}),flush=True)
