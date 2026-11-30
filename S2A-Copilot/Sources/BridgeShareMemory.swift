import Foundation

/// Local host credentials stay outside QLab workspaces and exported packages.
enum BridgeShareMemory {
    static var directory: URL {
        FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("S2A Pilot Bridge/Copilot",isDirectory:true)
    }
    static func file(_ workspace: String, directory: URL) -> URL {
        let key = Data(workspace.utf8).base64EncodedString().replacingOccurrences(of:"/",with:"_").replacingOccurrences(of:"+",with:"-")
        return directory.appendingPathComponent(key+".json")
    }
    static func load(_ workspace: String, directory: URL = BridgeShareMemory.directory) -> Data? {
        try? Data(contentsOf:file(workspace,directory:directory))
    }
    static func save(_ data: Data, workspace: String, directory: URL = BridgeShareMemory.directory) throws {
        let fm = FileManager.default
        try fm.createDirectory(at:directory,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        let destination = file(workspace,directory:directory)
        try data.write(to:destination,options:.atomic)
        try fm.setAttributes([.posixPermissions:0o600],ofItemAtPath:destination.path)
    }
    static func remove(_ workspace: String, directory: URL = BridgeShareMemory.directory) {
        try? FileManager.default.removeItem(at:file(workspace,directory:directory))
    }
}
