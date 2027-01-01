#!/usr/bin/env python3
"""Replay browser/native BLE requests through the installed 8.01.53 ARM code."""
from pathlib import Path
import math
import struct
import subprocess
import sys

from unicorn import UC_HOOK_CODE, UC_HOOK_MEM_READ
from unicorn.arm_const import UC_ARM_REG_R0, UC_ARM_REG_R1

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "firmware"))
from test_companion import (BLE_DMA, BLE_RING, BLE_TAIL, STATE, OUT, RF_AUDIO,
                            SI_PRESENT, SI_RX, SI_TX, Radio, fixture, fnv, r)
from usb_cdc import attach_usb


variant = sys.argv[2]
install = "--install" in sys.argv
if install:
    # Run the original USB loader and feed its verified result into the
    # application stage. The NOR persists between USB and BLE stages.
    archive = Path(sys.argv[1]).resolve()
    installed = subprocess.check_output([sys.executable, "-c", """
from pathlib import Path
from runpy import run_path
import sys
loader = run_path(str(Path(sys.argv[1]) / 'si4732-fm/build.py'))
stock = loader['BOOTLOADER'].read_bytes()
package = loader['unpack_firmware'](Path(sys.argv[2]).read_bytes())
layout = run_path(str(loader['V6'] / 'k10pro-fonts.py'))
installed, report = loader['flash_replay'](stock, package, 1, layout,
                                         loader['STOCK_STARTUP'], entry_label='stock_startup')
assert report['application_readback_matches'] and report['resident_bootloader_and_identity_unchanged']
sys.stdout.buffer.write(installed[8192:8192+len(package.raw)])
""", str(archive), str(OUT / f"{variant}-CPS.bin")])
    assert installed == (OUT / f"{variant}.raw").read_bytes()


class WorkbenchRadio(Radio):
    def capture_reply(self, *_):
        # The USB endpoint simulator consumes the stock reply FIFO.
        pass


board_class = WorkbenchRadio if install or "--serial" in sys.argv else Radio
board = board_class(variant, fixture(assets=not install and "--legacy" not in sys.argv))
board.put(SI_PRESENT, 0)
board.loop()
# Simulate the stock six-threshold gauge and four-sample battery average.
board.nor[0x20118:0x20124] = struct.pack("<6H", 1800, 1900, 2000, 2100, 2200, 2300)
board.run(0x0800eee0, max_instructions=300000)
board.uc.mem_write(0x200001c2, struct.pack("<4H", *([2100]*4)))
board.put_u32(0x40012450, 2100)
board.run(0x080056b0, registers=((UC_ARM_REG_R0,0),(UC_ARM_REG_R1,0)), max_instructions=300000)
name = "八字中文频道测试" if "--long-name" in sys.argv else "本地中继"
board.nor[24:40] = name.encode("gb2312").ljust(16, b"\0")
if "--long-name" in sys.argv:
    board.nor[15*64+24:15*64+40] = "A一二三四五六七B".encode("gb2312")
board.put(0x2000241f, 1)
board.put(0x2000017c, 1)
board.uc.mem_write(0x200022f8, struct.pack("<IbbBBIIi", 125933, ord("N"), ord("E"), 3, 0,
                                          31123333, 121234567, 19))
if install:
    usb = attach_usb(sys.argv[1], board)
    sequence = 0

    def installer_request(op, data=b"", sector=0):
        global sequence
        sequence += 1
        payload = struct.pack("<BBH", op, sector, sequence) + data
        reply = usb.transfer(r.frame(struct.pack("<HH", 0x4b80, len(payload)) + payload))
        assert reply and reply[:2] == b"\xab\xcd"
        body = bytes(value ^ r.XOR[i % 16] for i, value in enumerate(reply[4:-2]))
        assert body[:2] == b"\x81\x4b" and body[4:12] == struct.pack("<BBHBBH",op,sector,sequence,0,21,16)
        return body[12:-2]

    system, companion, text = [(OUT / name).read_bytes() for name in
                               ("system.bin", "companion.bin", "aprs-text.bin")]
    assert installer_request(255) == struct.pack("<II", fnv(system), fnv(companion))
    for offset in range(0, len(system), 256):
        installer_request(32 + offset//256, bytes(4) + system[offset:offset+256])
    for check, program, resource in ((51,52,companion),(49,50,text)):
        for offset in range(0,len(resource),256):
            sector, start = divmod(offset,4096)
            pointer = struct.pack("<I",start)
            page = resource[offset:offset+256]
            expected = struct.pack("<I",fnv(page))
            if installer_request(check,pointer,sector) != expected:
                installer_request(program,pointer+page,sector)
                assert installer_request(check,pointer,sector)==expected
    assert board.nor[0x304000:0x305000] == system
    assert board.nor[0x305000:0x30d000] == text
    assert board.nor[0x30d000:0x310000] == companion
    for slot in range(16):
        installer_request(0, sector=slot)
    for hook in usb.hooks:
        board.uc.hook_del(hook)
    board.data.clear()

last_si = b""
frequency = 0


def si_send(cpu, *_):
    global last_si, frequency
    address, size = (cpu.reg_read(reg) for reg in (UC_ARM_REG_R0, UC_ARM_REG_R1))
    last_si = bytes(cpu.mem_read(address, size))
    if last_si[0] == 0x40:
        frequency = int.from_bytes(last_si[2:4], "big")
    board.delay(cpu, None, None, None)


def si_receive(cpu, *_):
    address, size = (cpu.reg_read(reg) for reg in (UC_ARM_REG_R0, UC_ARM_REG_R1))
    reply = bytearray([0x81]) + bytearray(size - 1)
    if size == 16 and last_si == bytes([0x10]):
        reply[1]=0 if "--no-si" in sys.argv else 0x20
    if size >= 4 and last_si == b"\x42\x01":
        reply[2:4] = frequency.to_bytes(2, "big")
    cpu.mem_write(address, bytes(reply))
    board.delay(cpu, None, None, None)


for pc, hook in ((SI_TX, si_send), (SI_RX, si_receive), (0x0801D890, board.delay)):
    board.uc.hook_add(UC_HOOK_CODE, hook, begin=pc, end=pc)

# Execute the OEM power-up and GET_REV check. Only the physical I2C
# exchange is simulated. A missing device must stay unavailable.
board.run(0x0801a4b4, max_instructions=900000)
assert board.get(SI_PRESENT)==int("--no-si" not in sys.argv)
cfg=bytearray(128)
cfg[12:14]=struct.pack("<H",300)
cfg[14]=7
cfg[40:46]=b"N0TEST"
cfg[48:54]=b"APQSK8"
cfg[56:63]=b"WIDE1-1"
board.nor[0x1e000:0x1e080]=cfg

# Model the RTC synchronization flag instead of skipping either RTC routine.
board.put_u32(0x40002804, 1 << 5)

if "--panel" in sys.argv:
    board.wait(120)
    board.run(0x0801734c, max_instructions=550000)
    board.run(0x08015890, max_instructions=550000)  # redraw only lower seven pages
    if "--serial" in sys.argv:
        port = attach_usb(sys.argv[1], board)

serial = "--serial" in sys.argv
if install:
    print("# ready", flush=True)

# Model BLE module direction switching at the UART boundary. Do not
# count sleeps after the first transmitted byte or on a prior request.
if "--turnaround" in sys.argv:
    def note_delay(cpu, *_):
        global waited
        waited += cpu.reg_read(UC_ARM_REG_R0)

    def check_turnaround(cpu, *_):
        cmd = board.u32(cpu.reg_read(UC_ARM_REG_R0)) & 65535
        if cmd in (0x02bd,0x02c4,0x02c6,0x02d0,0x02d2,0x07b1,0x07db,0x07d1,0x07d3,0x07d7,0x07d9,0x07e1):
            assert waited >= 30, (hex(cmd), waited)

    waited = 0
    for pc, callback in ((0x0801d880,note_delay), (0x0801b370,check_turnaround)):
        board.uc.hook_add(UC_HOOK_CODE,callback,begin=pc,end=pc)



def audio_open():
    # Wait for the stock foreground task after configuration changes.
    for _ in range(260):
        if not any(board.get(0x20000000+i) for i in (0xb6,0x87,0xc4)): break
        board.loop()
    assert not any(board.get(0x20000000+i) for i in (0xb6,0x87,0xc4))
    board.loop(irq=4)
    for _ in range(25):
        if (port.tx[1] if serial else board.data): break
        board.loop()
    assert board.get(0x2000019a) == 4 and board.get(RF_AUDIO) == 1
    wire = drain()
    cmd = bytes(x ^ r.XOR[i] for i,x in enumerate(wire[4:6])) if serial else wire[4:6]
    assert cmd == bytes.fromhex("e207"), ("missing squelch-open event",wire[:12])
    return wire


audio_half = 0

def audio_frame():
    global audio_half
    size = int.from_bytes(board.uc.mem_read(STATE+14,2),"little")
    assert size in (320,448), size
    for block in range(7 if size == 448 else 4):
        half = audio_half
        audio_half ^= 1
        samples = [2048 + round(700 * math.sin(2 * math.pi * (96 * block + at) / 12)) for at in range(96)]
        board.adc_block(half,samples)
        board.direct_tick()
    data = drain()
    assert len(data) == 17+size//2
    return data


def audio_close():
    board.loop(irq=8)
    return drain()


def audio_blocks():
    data = audio_open() + b"".join(audio_frame() for _ in range(3)) + audio_close()
    assert len(data) == 48 + 3 * 177
    return data


def drain():
    if serial:
        for _ in range(8):
            if not port.registers[1][1] & 1: break
            port.complete_in(1)
        assert not port.registers[1][1] & 1
        wire = bytes(port.tx[1])
        port.tx[1].clear()
        return wire
    wire = bytes(board.data)
    board.data.clear()
    return wire


# Capture the factory handler's input at the hardware transmitter boundary.
# No RF output is executed, even if an unintended send reaches the fixture.
tx_frames=[]
def capture_tx(cpu,*_):
    addr=cpu.reg_read(UC_ARM_REG_R0)
    n=cpu.reg_read(UC_ARM_REG_R1)
    assert 18<=n<=128,n
    tx_frames.append(bytes(cpu.mem_read(addr,n)))
    board.delay(cpu,None,None,None)
board.uc.hook_add(UC_HOOK_CODE,capture_tx,begin=0x08005464,end=0x08005464)

def link_state(connected):
    if not connected:
        cursor = (200-board.u32(BLE_DMA))%200
        board.uc.mem_write(BLE_TAIL, struct.pack("<H", cursor))
    # Pass the module's link event through the stock UART dispatcher.
    assert board.request(0x0323, bytes([int(connected), 0, 0, 0])) == []
    assert board.get(0x20000162) == (3 if connected else 2)
    board.direct_tick()
    return drain()


if "--serial" not in sys.argv:
    # Execute the UART initializer as well as the foreground command parser.
    board.run(0x0801b214, registers=((UC_ARM_REG_R0,115200),), max_instructions=300000)
    assert drain()==bytes(1) and board.u32(BLE_DMA)==200
    link_state(False)
    link_state(True)

for line in sys.stdin:
    waited = 0
    item = line.strip()
    if item.startswith("tx-check "):
        assert tx_frames==[bytes.fromhex(item.split()[1])],tx_frames
        tx_frames.clear()
        reply=b""
    elif item in ("pass-on", "pass-off"):
        # A second client has already armed the disconnected radio.
        # Inject the control operation, not a fabricated status reply.
        assert not serial
        op=1 if item=='pass-on' else 2
        result=board.request(0x07d4,struct.pack("<4I",op,0x314159,120,3))
        assert result[0][0]==0x07d5 and result[0][1][4:8]==bytes(4),result
        board.wait(2)
        assert board.get(STATE)==(3 if op==1 else 0)
        reply=drain()
    elif item == "rx-open":
        board.loop(irq=4)
        board.wait(25)
        assert board.get(0x2000019a) == 4 and board.get(RF_AUDIO) == 1
        reply = drain()
    elif item == "uart-fault":
        assert not serial
        board.put_u32(BLE_DMA-4,0xa0)
        board.loop()
        assert board.u32(BLE_DMA-4)==0xa1 and board.u32(BLE_DMA)==200
        reply=drain()
    elif item == "adc-stall":
        def hold(*_):
            board.put_u32(0x40012400,0)
        stall=board.uc.hook_add(UC_HOOK_MEM_READ,hold,begin=0x40012400,end=0x40012400)
        reply=drain()
    elif item == "adc-release":
        board.uc.hook_del(stall)
        reply=drain()
    elif item == "wake":
        board.put(0x200000b8, 1)
        reply = drain()
    elif item in ("battery-low", "battery-normal"):
        adc = 1600 if item == "battery-low" else 2100
        board.put_u32(0x40012450, adc)
        board.uc.mem_write(0x200001c2, struct.pack("<4H", *([adc] * 4)))
        board.run(0x080056b0, registers=((UC_ARM_REG_R0,0),(UC_ARM_REG_R1,0)), max_instructions=300000)
        board.wait(120)
        reply = drain()
    elif item.startswith("hold-rx "):
        # Advance idle time in the OEM 10 ms clock without simulating
        # every idle CPU instruction. Inspect the RF synthesizer itself.
        _, hz, elapsed = item.split()
        board.put_u32(0x20000040, board.u32(0x20000040) + int(elapsed)-1)
        board.direct_tick()
        assert board.get(STATE) == 1 and board.hz() == int(hz), (hz,board.hz())
        reply = drain()
    elif item.startswith("ticks "):
        board.wait(int(item.split()[1]))
        reply = drain()
    elif item == "ptt-started":
        assert board.get(0x2000019a) == 1 and board.radio[0x33] & 32, "radio not in TX"
        reply = drain()
    elif item in ("ptt-released", "ptt-expired"):
        board.wait(6 if item == "ptt-released" else 60)
        assert board.get(0x2000019a) == 0 and not board.radio[0x33] & 32, "PTT still transmitting"
        assert not board.u32(0x20003764), "remote hold still active"
        reply = drain()
    elif item == "wait-key":
        board.wait(15)
        reply = drain()
    elif item == "wait-long":
        board.wait(145)
        reply = drain()
    elif item == "wait-side":
        board.wait(25)
        reply = drain()
    elif item == "local-menu":
        board.key(17)
        reply = drain()
    elif item == "aprs-rx":
        board.report(bytes.fromhex("82a0a4a64040e09c60868298986103f0") + b"!4000.00N/11600.00E>TEST")
        reply = drain()
    elif item == "audio-open":
        reply = audio_open()
    elif item == "audio-short":
        assert int.from_bytes(board.uc.mem_read(STATE+14,2),"little") == 320
        reply = b""
    elif item == "audio-compact":
        assert int.from_bytes(board.uc.mem_read(STATE+14,2),"little") == 448
        reply = b""
    elif item == "phone-muted":
        assert board.get(STATE+1) and board.get(STATE+26) and not board.gpio.registers["A"][20] & 64
        reply = drain()
    elif item == "expire-monitor":
        for _ in range(565):
            board.direct_tick()
        reply = drain()
    elif item == "speaker-restored":
        assert not board.get(STATE+1) and not board.get(STATE+26)
        assert board.gpio.registers["A"][20] & 64, "PA6 stayed muted during open RX"
        reply = drain()
    elif item == "phone-stopped":
        assert not board.get(STATE+1) and not board.get(STATE+26), "phone audio still active"
        reply = drain()
    elif item == "audio-next":
        reply = audio_frame()
    elif item == "audio-close":
        reply = audio_close()
    elif item == "audio":
        reply = audio_blocks()
    elif item == "settle":
        board.wait(155)
        reply = drain()
    elif item == "disconnect":
        reply = link_state(False)
    elif item == "reconnect":
        reply = link_state(True)
    elif "--serial" in sys.argv:
        reply = port.transfer(bytes.fromhex(item)) or b""
        port.tx[1].clear()
    else:
        # Feed the UART DMA ring just as a forwarding BLE module would do.
        # Keep the firmware's own CRC and packet length untouched on return.
        data = bytes.fromhex(item)
        cursor = (200-board.u32(BLE_DMA))%200
        for byte in data:
            board.put(BLE_RING+cursor,byte)
            cursor = (cursor+1)%200
        board.put_u32(BLE_DMA,200-cursor)
        board.loop()
        reply = drain()
    print(reply.hex() or "-", flush=True)
