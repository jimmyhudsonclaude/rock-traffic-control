// Draws the app icon and Fire TV banner. Run: swift make_icons.swift
import AppKit

func render(_ w: Int, _ h: Int, _ path: String, showText: Bool) {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    NSColor(red: 0.04, green: 0.063, blue: 0.125, alpha: 1).setFill()
    NSRect(x: 0, y: 0, width: w, height: h).fill()
    let cyan = NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1)
    let planeSize = CGFloat(showText ? h * 2 / 5 : h * 6 / 10)
    let cfg = NSImage.SymbolConfiguration(pointSize: planeSize, weight: .bold)
    if let plane = NSImage(systemSymbolName: "airplane", accessibilityDescription: nil)?.withSymbolConfiguration(cfg) {
        let tinted = NSImage(size: plane.size, flipped: false) { r in
            plane.draw(in: r); cyan.set(); r.fill(using: .sourceAtop); return true
        }
        let x = showText ? CGFloat(w) * 0.07 : (CGFloat(w) - plane.size.width) / 2
        tinted.draw(in: NSRect(x: x, y: (CGFloat(h) - plane.size.height) / 2, width: plane.size.width, height: plane.size.height))
    }
    if showText {
        let font = NSFont.systemFont(ofSize: CGFloat(h) * 0.15, weight: .heavy)
        let attrs: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: NSColor.white]
        let lines = ["Rock Traffic", "Control"]
        for (i, line) in lines.enumerated() {
            let y = CGFloat(h) * (i == 0 ? 0.5 : 0.3)
            NSAttributedString(string: line, attributes: attrs).draw(at: NSPoint(x: CGFloat(w) * 0.36, y: y))
        }
    }
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}
render(512, 512, "res/drawable/icon.png", showText: false)
render(320, 180, "res/drawable/banner.png", showText: true)
