import AppKit
import Foundation
let args=CommandLine.arguments
let spec=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:args[1]))) as! [String:Any]
let source=NSImage(contentsOfFile:spec["source"] as! String)!
let width=spec["width"] as? Int ?? 720, height=spec["height"] as? Int ?? 1280
let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:width,pixelsHigh:height,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:bitmap)
source.draw(in:NSRect(x:0,y:0,width:width,height:height))
for item in spec["texts"] as! [[String:Any]] {
 let size=item["size"] as? Double ?? 32
 let style=NSMutableParagraphStyle();style.lineBreakMode = .byWordWrapping
 style.alignment=(item["center"] as? Bool ?? false) ? .center : .left
 style.lineSpacing=8
 let color=item["color"] as? [Double] ?? [1,1,1]
 let font=NSFont(name:item["font"] as? String ?? "Thonburi",size:size) ?? NSFont.systemFont(ofSize:size)
 let attributes:[NSAttributedString.Key:Any]=[.font:font,.foregroundColor:NSColor(red:color[0],green:color[1],blue:color[2],alpha:1),.paragraphStyle:style]
 let x=item["x"] as? Double ?? 40,y=item["y"] as? Double ?? 40,w=item["w"] as? Double ?? 640,h=item["h"] as? Double ?? 180
 (item["text"] as! NSString).draw(in:NSRect(x:x,y:Double(height)-y-h,width:w,height:h),withAttributes:attributes)
}
NSGraphicsContext.restoreGraphicsState()
try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:spec["output"] as! String))
