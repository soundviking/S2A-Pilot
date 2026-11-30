import AppKit
import CoreText

/// Offline PDF of the selected imported number, including current Bridge edits.
enum BridgeRundownPDF {
    static func suggestedName(_ title: String) -> String {
        let invalid = CharacterSet(charactersIn: "/\\:\n\r\0")
        let name = title.components(separatedBy: invalid).joined(separator: "-").trimmingCharacters(in: .whitespacesAndNewlines)
        return String((name.isEmpty ? "S2A Pilot" : name).prefix(120)) + "-conduite.pdf"
    }

    static func data(show: SavedShowCue, title: String, projectFolder: URL?, language: String, catalog: [String: [String: String]] = BridgeStrings.catalog) throws -> Data {
        let output = NSMutableData()
        guard let consumer = CGDataConsumer(data: output as CFMutableData) else { throw CocoaError(.fileWriteUnknown) }
        var bounds = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)
        let metadata: [String: Any] = [kCGPDFContextTitle as String: title, kCGPDFContextAuthor as String: "S2A Production", kCGPDFContextCreator as String: "S2A Pilot Bridge"]
        guard let context = CGContext(consumer: consumer, mediaBox: &bounds, metadata as CFDictionary) else { throw CocoaError(.fileWriteUnknown) }
        let original = NSGraphicsContext.current
        defer { NSGraphicsContext.current = original }
        let ink = NSColor(calibratedWhite: 0.12, alpha: 1), muted = NSColor(calibratedWhite: 0.4, alpha: 1)
        let font = NSFont.systemFont(ofSize: 10.5), bold = NSFont.boldSystemFont(ofSize: 11)
        let left: CGFloat = 32, right: CGFloat = 563, bottom: CGFloat = 782, textX: CGFloat = 144
        var y: CGFloat = 94, page = 0, open = false
        func draw(_ text: String, x: CGFloat, y: CGFloat, font: NSFont, color: NSColor = NSColor.black) {
            (text as NSString).draw(at: NSPoint(x: x, y: y), withAttributes: [.font: font, .foregroundColor: color])
        }
        func lines(_ text: String, width: CGFloat, font: NSFont) -> [String] {
            let attributed = NSAttributedString(string: text, attributes: [.font: font])
            let typesetter = CTTypesetterCreateWithAttributedString(attributed as CFAttributedString)
            let string = text as NSString
            var result: [String] = [], offset = 0
            while offset < string.length {
                let count = max(1, CTTypesetterSuggestLineBreak(typesetter, offset, Double(width)))
                let length = min(count, string.length - offset)
                result.append(string.substring(with: NSRange(location: offset, length: length)).trimmingCharacters(in: .newlines))
                offset += length
            }
            return result.isEmpty ? [""] : result
        }
        func newPage() {
            if open { context.endPDFPage() }
            context.beginPDFPage(nil); open = true; page += 1
            context.translateBy(x: 0, y: bounds.height); context.scaleBy(x: 1, y: -1)
            NSGraphicsContext.current = NSGraphicsContext(cgContext: context, flipped: true)
            context.setFillColor(NSColor.white.cgColor); context.fill(bounds)
            draw("S2A PILOT", x: left, y: 25, font: .boldSystemFont(ofSize: 11), color: muted)
            let titleLines = lines(title, width: right-left, font: .boldSystemFont(ofSize: 17))
            for (i,line) in titleLines.prefix(2).enumerated() { draw(line, x: left, y: 44 + CGFloat(i)*21, font: .boldSystemFont(ofSize: 17), color: ink) }
            y = titleLines.count > 1 ? 112 : 91
            draw(BridgeStrings.text("Conduite technique", language: language, catalog: catalog), x: left, y: y-21, font: .systemFont(ofSize: 10), color: muted)
            draw("S2A Production · " + String(page), x: left, y: 809, font: .systemFont(ofSize: 9), color: muted)
        }
        func rule() {
            context.setStrokeColor(NSColor(calibratedWhite: 0.82, alpha: 1).cgColor)
            context.setLineWidth(0.5); context.move(to: CGPoint(x:left,y:y)); context.addLine(to: CGPoint(x:right,y:y)); context.strokePath()
        }
        let builtins: [ShowCueProject.CueType] = [
            .init(id:"none",name:BridgeStrings.text("Sans type",language:language,catalog:catalog),color:"#788391"),
            .init(id:"sound",name:BridgeStrings.text("Son",language:language,catalog:catalog),color:"#2563a4"),
            .init(id:"light",name:BridgeStrings.text("Lumière",language:language,catalog:catalog),color:"#8b6500"),
            .init(id:"effect",name:"FX",color:"#b03343")]
        let types = Dictionary((builtins + (show.customCueTypes ?? [])).map { ($0.id,$0) }, uniquingKeysWith: { _,new in new })
        newPage()
        for cue in show.cues.sorted(by: { $0.time == $1.time ? $0.index < $1.index : $0.time < $1.time }) {
            if y + 70 > bottom { newPage() }
            rule(); y += 10
            let startY = y, startPage = page
            draw(String(cue.index), x:left, y:y, font:bold, color:muted)
            draw(cue.timeText, x:left+25, y:y, font:.monospacedDigitSystemFont(ofSize:9,weight:.regular), color:ink)
            var imageHeight: CGFloat = 0
            if let path = show.imagePaths[String(cue.index)], let root = projectFolder {
                let url = path.hasPrefix("/") ? URL(fileURLWithPath:path) : root.appendingPathComponent(path)
                if let image = NSImage(contentsOf:url), image.size.width > 0, image.size.height > 0 {
                    let scale = min(96 / image.size.width, 54 / image.size.height)
                    image.draw(in: NSRect(x:left,y:y+19,width:image.size.width*scale,height:image.size.height*scale),from:.zero,operation:.sourceOver,fraction:1,respectFlipped:true,hints:nil)
                    imageHeight = 75
                }
            }
            var blocks: [(String,NSFont,NSColor)] = [(cue.name,bold,ink)]
            let ids = (cue.cueTypeIds ?? cue.cueTypeId.map { [$0] } ?? []).filter { $0 != "none" }
            if !ids.isEmpty { blocks.append((ids.compactMap { types[$0]?.name }.joined(separator:" · "),.systemFont(ofSize:9),muted)) }
            if let descriptions = cue.typeDescriptions, !ids.isEmpty {
                for id in ids { if let text = descriptions[id], !text.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty { blocks.append(((types[id]?.name ?? id)+" — "+text,font,ink)) } }
            } else if let text = cue.description, !text.isEmpty { blocks.append((text,font,ink)) }
            for (text,lineFont,color) in blocks {
                for line in lines(text,width:right-textX,font:lineFont) {
                    if y + 16 > bottom { newPage(); draw(String(cue.index),x:left,y:y,font:bold,color:muted);draw(cue.timeText,x:left+25,y:y,font:.monospacedDigitSystemFont(ofSize:9,weight:.regular),color:ink) }
                    draw(line,x:textX,y:y,font:lineFont,color:color); y += 16
                }
                y += 4
            }
            if page == startPage { y = max(y,startY+imageHeight) }
            y += 8
        }
        if open { context.endPDFPage() }; context.closePDF()
        return output as Data
    }
}
